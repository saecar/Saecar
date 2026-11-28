<?php

use App\Enums\OAuthProvider;
use App\Enums\UserRole;
use App\Models\ServiceAddon;
use App\Models\ServicePackage;
use App\Models\User;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\User as SocialiteTwoUser;

test('invalid oauth provider returns not found', function () {
    $this->get('/auth/invalid/redirect')->assertNotFound();
});

test('user is redirected to google and github oauth providers', function (string $provider) {
    Socialite::fake($provider);

    $this->get("/auth/{$provider}/redirect")->assertRedirect();
})->with(['google', 'github']);

test('google oauth callback creates client account and logs user in', function () {
    Socialite::fake('google', SocialiteTwoUser::fake([
        'id' => 'google-999',
        'name' => 'Budi Santoso',
        'email' => 'budi@example.com',
        'avatar' => 'https://example.com/avatar.png',
    ]));

    $response = $this->get('/auth/google/callback');

    $response->assertRedirect('/chat');
    $this->assertAuthenticated();

    $this->assertDatabaseHas('users', [
        'email' => 'budi@example.com',
        'name' => 'Budi Santoso',
        'role' => UserRole::Client->value,
    ]);

    $this->assertDatabaseHas('social_accounts', [
        'provider' => OAuthProvider::Google->value,
        'provider_id' => 'google-999',
    ]);

    $this->getJson('/api/v1/me')
        ->assertOk()
        ->assertJsonPath('data.email', 'budi@example.com')
        ->assertJsonPath('data.is_owner', false);
});

test('github oauth callback promotes configured owner username to owner role', function () {
    config()->set('services.portfolio.owner_github_username', 'saecar');

    Socialite::fake('github', SocialiteTwoUser::fake([
        'id' => 'gh-101',
        'name' => 'Saecar',
        'nickname' => 'saecar',
        'email' => 'owner@example.com',
    ]));

    $this->get('/auth/github/callback')->assertRedirect('/chat');

    $user = User::query()->where('email', 'owner@example.com')->firstOrFail();

    expect($user->role)->toBe(UserRole::Owner)
        ->and($user->github_username)->toBe('saecar')
        ->and($user->isOwner())->toBeTrue();
});

test('oauth callback converts pending session quotation into persisted quotation and private chat room', function () {
    $package = ServicePackage::factory()->create([
        'name' => 'Company Profile',
        'base_price' => 3000000,
    ]);
    $addon = ServiceAddon::factory()->create([
        'name' => 'Payment Gateway',
        'price_value' => 1000000,
    ]);

    Socialite::fake('google', SocialiteTwoUser::fake([
        'id' => 'google-quote-1',
        'name' => 'Rina',
        'email' => 'rina@example.com',
    ]));

    $this->withSession([
        'intended_quotation' => [
            'package_id' => $package->id,
            'addon_ids' => [$addon->id],
            'client_notes' => 'Butuh selesai bulan depan.',
        ],
    ]);

    $response = $this->get('/auth/google/callback');

    $user = User::query()->where('email', 'rina@example.com')->firstOrFail();
    $room = $user->chatRooms()->firstOrFail();

    $response->assertRedirect('/chat?room='.$room->uuid);

    $this->assertDatabaseHas('service_quotations', [
        'user_id' => $user->id,
        'service_package_id' => $package->id,
        'chat_room_id' => $room->id,
        'total_price' => 4000000,
    ]);
});

test('unauthenticated requests to protected api endpoints return unauthorized json', function () {
    $this->get('/api/v1/me')->assertUnauthorized();
    $this->get('/api/v1/chat/rooms')->assertUnauthorized();
    $this->post('/api/v1/quotations', [])->assertUnauthorized();
});
