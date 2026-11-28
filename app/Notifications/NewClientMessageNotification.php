<?php

namespace App\Notifications;

use App\Models\ChatMessage;
use App\Models\ChatRoom;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;

class NewClientMessageNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly ChatRoom $chatRoom,
        public readonly ChatMessage $chatMessage,
        public readonly string $senderName,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $excerpt = Str::limit($this->chatMessage->body, 200);

        return (new MailMessage)
            ->subject("Pesan Baru dari {$this->senderName} — {$this->chatRoom->subject}")
            ->greeting('Halo!')
            ->line("Ada pesan baru masuk di ruang konsultasi \"{$this->chatRoom->subject}\".")
            ->line("Pengirim: {$this->senderName}")
            ->line("Isi pesan: {$excerpt}")
            ->action('Buka Ruang Chat', url("/chat?room={$this->chatRoom->uuid}"))
            ->line('Balas melalui dashboard admin portofolio.');
    }
}
