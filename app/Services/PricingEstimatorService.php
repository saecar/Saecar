<?php

namespace App\Services;

use App\Enums\AddonPricingMode;
use App\Enums\ChatMessageType;
use App\Enums\QuotationStatus;
use App\Models\ServiceAddon;
use App\Models\ServicePackage;
use App\Models\ServiceQuotation;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PricingEstimatorService
{
    public function __construct(
        private ChatService $chatService,
    ) {}

    /**
     * @param  array<int, int>  $addonIds
     * @return array{
     *     package: array{
     *         id: int,
     *         name: string,
     *         slug: string,
     *         price_type: string,
     *         currency: string,
     *         base_price: int,
     *         estimated_days_min: int,
     *         estimated_days_max: int,
     *     },
     *     addons: list<array{
     *         id: int,
     *         name: string,
     *         slug: string,
     *         category: string,
     *         pricing_mode: string,
     *         price_value: int,
     *         computed_amount: int,
     *         extra_days: int,
     *     }>,
     *     base_price: int,
     *     addons_total: int,
     *     discount_amount: int,
     *     total_price: int,
     *     estimated_days_min: int,
     *     estimated_days_max: int,
     * }
     */
    public function estimate(ServicePackage $package, array $addonIds = []): array
    {
        /** @var Collection<int, ServiceAddon> $addons */
        $addons = $addonIds === []
            ? new Collection
            : ServiceAddon::query()
                ->active()
                ->whereIn('id', array_values(array_unique($addonIds)))
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

        $basePrice = $package->base_price;
        $addonsTotal = 0;
        $extraDays = 0;
        $addonsBreakdown = [];

        foreach ($addons as $addon) {
            $computedAmount = match ($addon->pricing_mode) {
                AddonPricingMode::Fixed => $addon->price_value,
                AddonPricingMode::Percentage => (int) round($basePrice * ($addon->price_value / 100)),
            };

            $addonsTotal += $computedAmount;
            $extraDays += $addon->extra_days;

            $addonsBreakdown[] = [
                'id' => $addon->id,
                'name' => $addon->name,
                'slug' => $addon->slug,
                'category' => $addon->category->value,
                'pricing_mode' => $addon->pricing_mode->value,
                'price_value' => $addon->price_value,
                'computed_amount' => $computedAmount,
                'extra_days' => $addon->extra_days,
            ];
        }

        $discountAmount = 0;
        $totalPrice = max(0, $basePrice + $addonsTotal - $discountAmount);

        return [
            'package' => [
                'id' => $package->id,
                'name' => $package->name,
                'slug' => $package->slug,
                'price_type' => $package->price_type->value,
                'currency' => $package->currency,
                'base_price' => $basePrice,
                'estimated_days_min' => $package->estimated_days_min,
                'estimated_days_max' => $package->estimated_days_max,
            ],
            'addons' => $addonsBreakdown,
            'base_price' => $basePrice,
            'addons_total' => $addonsTotal,
            'discount_amount' => $discountAmount,
            'total_price' => $totalPrice,
            'estimated_days_min' => $package->estimated_days_min + $extraDays,
            'estimated_days_max' => $package->estimated_days_max + $extraDays,
        ];
    }

    /**
     * @param  array<int, int>  $addonIds
     */
    public function createQuotationWithChat(
        User $client,
        ServicePackage $package,
        array $addonIds = [],
        ?string $clientNotes = null,
    ): ServiceQuotation {
        $estimate = $this->estimate($package, $addonIds);

        [$quotation, $room] = DB::transaction(function () use ($client, $package, $estimate, $clientNotes): array {
            $room = $this->chatService->getOrCreateOpenRoomForClient(
                client: $client,
                subject: "Estimasi: {$package->name}",
            );

            $quotation = ServiceQuotation::query()->create([
                'code' => $this->generateUniqueCode(),
                'user_id' => $client->id,
                'service_package_id' => $package->id,
                'chat_room_id' => $room->id,
                'package_snapshot' => $estimate['package'],
                'addons_snapshot' => $estimate['addons'],
                'base_price' => $estimate['base_price'],
                'addons_total' => $estimate['addons_total'],
                'discount_amount' => $estimate['discount_amount'],
                'total_price' => $estimate['total_price'],
                'estimated_days_min' => $estimate['estimated_days_min'],
                'estimated_days_max' => $estimate['estimated_days_max'],
                'client_notes' => $clientNotes !== null ? trim($clientNotes) : null,
                'status' => QuotationStatus::Discussing,
            ]);

            return [$quotation, $room];
        });

        $formattedTotal = number_format($quotation->total_price, 0, ',', '.');
        $addonNames = implode(', ', array_map(
            static fn (array $addon): string => $addon['name'],
            $estimate['addons'],
        ));
        $summaryLines = [
            "Estimasi Penawaran #{$quotation->code}",
            "Paket: {$package->name}",
            $addonNames !== '' ? "Fitur Tambahan: {$addonNames}" : 'Fitur Tambahan: Tidak ada',
            "Estimasi Total: Rp {$formattedTotal}",
            "Estimasi Waktu: {$quotation->estimated_days_min}-{$quotation->estimated_days_max} hari kerja",
        ];

        if ($quotation->client_notes !== null && $quotation->client_notes !== '') {
            $summaryLines[] = "Catatan: {$quotation->client_notes}";
        }

        $this->chatService->sendMessage(
            room: $room,
            sender: $client,
            body: implode("\n", $summaryLines),
            type: ChatMessageType::QuotationCard,
            payload: [
                'quotation_id' => $quotation->id,
                'code' => $quotation->code,
                'package' => $estimate['package'],
                'addons' => $estimate['addons'],
                'total_price' => $quotation->total_price,
                'estimated_days_min' => $quotation->estimated_days_min,
                'estimated_days_max' => $quotation->estimated_days_max,
            ],
        );

        return $quotation->load(['servicePackage', 'chatRoom']);
    }

    private function generateUniqueCode(): string
    {
        $year = now()->format('Y');

        do {
            $code = "QT-{$year}-".strtoupper(Str::random(6));
        } while (ServiceQuotation::query()->where('code', $code)->exists());

        return $code;
    }
}
