<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\QuotationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ServiceQuotationResource;
use App\Models\ServiceQuotation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class QuotationController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        $quotations = ServiceQuotation::query()
            ->with(['user', 'chatRoom'])
            ->latest('id')
            ->paginate($perPage);

        return ServiceQuotationResource::collection($quotations);
    }

    public function updateStatus(Request $request, ServiceQuotation $quotation): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::enum(QuotationStatus::class)],
        ]);

        $quotation->update([
            'status' => QuotationStatus::from($validated['status']),
        ]);

        return response()->json([
            'data' => ServiceQuotationResource::make($quotation->fresh(['chatRoom'])),
        ]);
    }
}
