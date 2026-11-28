<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\ChatMessageResource;
use App\Http\Resources\ChatRoomResource;
use App\Models\ChatRoom;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ChatController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        if ($user === null) {
            return Inertia::render('chat/index', [
                'rooms' => [],
                'activeRoomUuid' => null,
                'initialMessages' => [],
            ]);
        }

        $query = ChatRoom::query()->with([
            'client',
            'latestMessage.sender',
            'latestQuotation',
        ]);

        if (! $user->isOwner()) {
            $query->where('user_id', $user->id);
        }

        $rooms = $query
            ->orderByDesc('last_message_at')
            ->orderByDesc('id')
            ->limit(30)
            ->get();

        $requestedUuid = $request->string('room')->toString();
        $activeRoom = $requestedUuid !== ''
            ? $rooms->firstWhere('uuid', $requestedUuid)
            : $rooms->first();

        $messages = $activeRoom !== null
            ? $activeRoom->messages()
                ->with('sender')
                ->orderByDesc('id')
                ->limit(50)
                ->get()
                ->reverse()
                ->values()
            : collect();

        return Inertia::render('chat/index', [
            'rooms' => ChatRoomResource::collection($rooms)->resolve($request),
            'activeRoomUuid' => $activeRoom?->uuid,
            'initialMessages' => ChatMessageResource::collection($messages)->resolve($request),
        ]);
    }
}
