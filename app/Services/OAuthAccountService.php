<?php

namespace App\Services;

use App\Enums\OAuthProvider;
use App\Enums\UserRole;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as SocialiteUser;
use RuntimeException;

class OAuthAccountService
{
    public function __construct(
        private AuditLogService $auditLogService,
    ) {}

    public function resolveUser(OAuthProvider $provider, SocialiteUser $socialiteUser, ?string $ipAddress = null): User
    {
        $providerId = (string) $socialiteUser->getId();
        $email = $socialiteUser->getEmail();
        $name = $socialiteUser->getName() ?: $socialiteUser->getNickname() ?: 'Pengguna';
        $avatar = $socialiteUser->getAvatar();
        $nickname = $socialiteUser->getNickname();

        if ($providerId === '') {
            throw new RuntimeException('ID pengguna OAuth tidak valid.');
        }

        return DB::transaction(function () use ($provider, $providerId, $email, $name, $avatar, $nickname, $ipAddress): User {
            $socialAccount = SocialAccount::query()
                ->where('provider', $provider)
                ->where('provider_id', $providerId)
                ->first();

            $user = $socialAccount?->user;

            if ($user === null && is_string($email) && $email !== '') {
                $user = User::query()
                    ->whereRaw('LOWER(email) = ?', [Str::lower($email)])
                    ->first();
            }

            if ($user === null) {
                if (! is_string($email) || $email === '') {
                    throw new RuntimeException('Akun OAuth tidak memiliki alamat email yang dapat diakses.');
                }

                $user = User::query()->create([
                    'name' => $name,
                    'email' => Str::lower($email),
                    'email_verified_at' => now(),
                    'password' => null,
                    'role' => $this->determineRole($email, $provider, $nickname),
                    'avatar_url' => $avatar,
                    'github_username' => $provider === OAuthProvider::Github ? $nickname : null,
                    'last_seen_at' => now(),
                ]);
            } else {
                $updates = [
                    'last_seen_at' => now(),
                ];

                if ($user->email_verified_at === null) {
                    $updates['email_verified_at'] = now();
                }

                if ($avatar !== null && $avatar !== '') {
                    $updates['avatar_url'] = $avatar;
                }

                if ($provider === OAuthProvider::Github && $nickname !== null && $nickname !== '') {
                    $updates['github_username'] = $nickname;
                }

                if ($this->shouldPromoteToOwner($user->email, $provider, $nickname)) {
                    $updates['role'] = UserRole::Owner;
                }

                $user->update($updates);
            }

            SocialAccount::query()->updateOrCreate(
                [
                    'user_id' => $user->id,
                    'provider' => $provider,
                ],
                [
                    'provider_id' => $providerId,
                    'provider_email' => is_string($email) ? Str::lower($email) : null,
                    'avatar_url' => $avatar,
                ]
            );

            $this->auditLogService->record(
                action: 'auth.oauth_login',
                user: $user,
                targetType: 'user',
                targetSlug: (string) $user->id,
                actor: $user->email,
                ipAddress: $ipAddress,
                metadata: ['provider' => $provider->value],
            );

            return $user->fresh() ?? $user;
        });
    }

    private function determineRole(string $email, OAuthProvider $provider, ?string $nickname): UserRole
    {
        return $this->shouldPromoteToOwner($email, $provider, $nickname)
            ? UserRole::Owner
            : UserRole::Client;
    }

    private function shouldPromoteToOwner(string $email, OAuthProvider $provider, ?string $nickname): bool
    {
        $ownerEmails = config('services.portfolio.owner_emails', []);
        if (is_array($ownerEmails)) {
            $normalizedEmails = array_map(
                static fn (mixed $item): string => Str::lower(trim((string) $item)),
                $ownerEmails,
            );
            if (in_array(Str::lower($email), $normalizedEmails, true)) {
                return true;
            }
        }

        if ($provider === OAuthProvider::Github && is_string($nickname) && $nickname !== '') {
            $ownerGithub = config('services.portfolio.owner_github_username');
            if (is_string($ownerGithub) && $ownerGithub !== '' && Str::lower($nickname) === Str::lower($ownerGithub)) {
                return true;
            }
        }

        return false;
    }
}
