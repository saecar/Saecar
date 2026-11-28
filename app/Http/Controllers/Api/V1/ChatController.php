<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ChatRoomStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Chat\StoreChatMessageRequest;
use App\Http\Requests\Chat\StoreChatRoomRequest;
use App\Http\Requests\Chat\UpdateChatRoomStatusRequest;
use App\Http\Resources\ChatMessageResource;
use App\Http\Resources\ChatRoomResource;
use App\Models\ChatMessage;
use App\Models\ChatRoom;
use App\Services\ChatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class ChatController extends Controller
{
    public function rooms(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();
        abort_if($user === null, 401);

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
            ->paginate(20);

        return ChatRoomResource::collection($rooms);
    }

    public function storeRoom(StoreChatRoomRequest $request, ChatService $chatService): JsonResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $subject = $request->string('subject')->trim()->toString();
        $room = $chatService->getOrCreateOpenRoomForClient(
            client: $user,
            subject: $subject !== '' ? $subject : null,
        );

        $room->load(['client', 'latestMessage.sender', 'latestQuotation']);

        return response()->json([
            'data' => ChatRoomResource::make($room),
        ]);
    }

    public function messages(Request $request, ChatRoom $room): AnonymousResourceCollection
    {
        Gate::authorize('view', $room);

        $perPage = min(max($request->integer('per_page', 30), 1), 100);

        $messages = $room->messages()
            ->with('sender')
            ->orderByDesc('id')
            ->paginate($perPage);

        return ChatMessageResource::collection($messages);
    }

    public function sendMessage(
        StoreChatMessageRequest $request,
        ChatRoom $room,
        ChatService $chatService,
    ): JsonResponse {
        Gate::authorize('sendMessage', $room);

        $user = $request->user();
        abort_if($user === null, 401);

        $message = $chatService->sendMessage(
            room: $room,
            sender: $user,
            body: $request->string('body')->toString(),
        );

        return response()->json([
            'data' => ChatMessageResource::make($message),
        ], 201);
    }

    public function markAsRead(Request $request, ChatRoom $room, ChatService $chatService): JsonResponse
    {
        Gate::authorize('markAsRead', $room);

        $user = $request->user();
        abort_if($user === null, 401);

        $chatService->markAsRead($room, $user);

        return response()->json(['message' => 'Status baca diperbarui.']);
    }

    public function updateStatus(UpdateChatRoomStatusRequest $request, ChatRoom $room): JsonResponse
    {
        Gate::authorize('updateStatus', $room);

        $room->update([
            'status' => ChatRoomStatus::from($request->string('status')->toString()),
        ]);

        return response()->json([
            'data' => ChatRoomResource::make($room->fresh(['client', 'latestQuotation'])),
        ]);
    }

    public function deleteMessage(ChatMessage $message): JsonResponse
    {
        Gate::authorize('delete', $message);

        $message->delete();

        return response()->json(['message' => 'Pesan dihapus.']);
    }
}
