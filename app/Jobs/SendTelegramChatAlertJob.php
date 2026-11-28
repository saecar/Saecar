<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class SendTelegramChatAlertJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /**
     * @var array<int, int>
     */
    public array $backoff = [5, 15, 30];

    public function __construct(
        public readonly string $roomUuid,
        public readonly string $subject,
        public readonly string $senderName,
        public readonly string $messagePreview,
    ) {}

    public function handle(): void
    {
        $token = config('services.telegram.bot_token');
        $chatId = config('services.telegram.chat_id');

        if (! is_string($token) || $token === '' || ! is_string($chatId) || $chatId === '') {
            return;
        }

        $text = implode("\n", [
            'Pesan Chat Baru di Portofolio',
            "Ruang: {$this->subject}",
            "Pengirim: {$this->senderName}",
            'Pesan: '.Str::limit($this->messagePreview, 300),
            'Link: '.url("/chat?room={$this->roomUuid}"),
        ]);

        Http::connectTimeout(5)
            ->timeout(10)
            ->post("https://api.telegram.org/bot{$token}/sendMessage", [
                'chat_id' => $chatId,
                'text' => $text,
            ])
            ->throw();
    }
}
