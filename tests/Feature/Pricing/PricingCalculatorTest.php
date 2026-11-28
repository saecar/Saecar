<?php

use App\Enums\AddonPricingMode;
use App\Enums\ChatMessageType;
use App\Enums\QuotationStatus;
use App\Enums\ServicePriceType;
use App\Events\ChatMessageSent;
use App\Models\ServiceAddon;
use App\Models\ServicePackage;
use App\Models\User;
use App\Notifications\NewClientMessageNotification;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;

test('public services endpoint lists only active packages and addons', function () {
    ServicePackage::factory()->create(['name' => 'Paket Aktif', 'is_active' => true]);
    ServicePackage::factory()->inactive()->create(['name' => 'Paket Nonaktif']);

    ServiceAddon::factory()->create(['name' => 'Addon Aktif', 'is_active' => true]);
    ServiceAddon::factory()->inactive()->create(['name' => 'Addon Nonaktif']);

    $this->getJson('/api/v1/services')
        ->assertOk()
        ->assertJsonCount(1, 'packages')
        ->assertJsonCount(1, 'addons')
        ->assertJsonPath('packages.0.name', 'Paket Aktif')
        ->assertJsonPath('addons.0.name', 'Addon Aktif');
});

test('pricing estimator calculates fixed and percentage addons accurately on server', function () {
    $package = ServicePackage::factory()->create([
        'base_price' => 4000000,
        'estimated_days_min' => 7,
        'estimated_days_max' => 10,
    ]);

    $fixedAddon = ServiceAddon::factory()->create([
        'pricing_mode' => AddonPricingMode::Fixed,
        'price_value' => 750000,
        'extra_days' => 2,
    ]);

    $percentAddon = ServiceAddon::factory()->percentage(25)->create([
        'extra_days' => 0,
    ]);

    $response = $this->postJson('/api/v1/pricing/estimate', [
        'package_id' => $package->id,
        'addon_ids' => [$fixedAddon->id, $percentAddon->id],
    ]);

    $response->assertOk()
        ->assertJsonPath('data.base_price', 4000000)
        ->assertJsonPath('data.addons_total', 1750000)
        ->assertJsonPath('data.total_price', 5750000)
        ->assertJsonPath('data.estimated_days_min', 9)
        ->assertJsonPath('data.estimated_days_max', 12);
});

test('pricing estimator rejects inactive package or addons', function () {
    $inactivePackage = ServicePackage::factory()->inactive()->create();
    $activePackage = ServicePackage::factory()->create();
    $inactiveAddon = ServiceAddon::factory()->inactive()->create();

    $this->postJson('/api/v1/pricing/estimate', [
        'package_id' => $inactivePackage->id,
    ])->assertUnprocessable();

    $this->postJson('/api/v1/pricing/estimate', [
        'package_id' => $activePackage->id,
        'addon_ids' => [$inactiveAddon->id],
    ])->assertUnprocessable();
});

test('authenticated client can save quotation which opens private chat room with quotation card', function () {
    $owner = User::factory()->owner()->create();
    $client = User::factory()->create();
    $package = ServicePackage::factory()->create([
        'name' => 'Custom Web App',
        'base_price' => 6000000,
    ]);
    $addon = ServiceAddon::factory()->create([
        'name' => 'Login OAuth',
        'price_value' => 500000,
    ]);

    Event::fake([ChatMessageSent::class]);
    Notification::fake();

    $response = $this->actingAs($client)->postJson('/api/v1/quotations', [
        'package_id' => $package->id,
        'addon_ids' => [$addon->id],
        'client_notes' => 'Perlu integrasi dengan domain perusahaan.',
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.total_price', 6500000)
        ->assertJsonPath('data.status', QuotationStatus::Discussing->value);

    $roomUuid = $response->json('data.chat_room_uuid');
    expect($roomUuid)->not->toBeNull();

    $this->assertDatabaseHas('chat_messages', [
        'user_id' => $client->id,
        'message_type' => ChatMessageType::QuotationCard->value,
    ]);

    Event::assertDispatched(ChatMessageSent::class, function (ChatMessageSent $event) use ($roomUuid): bool {
        return $event->roomUuid === $roomUuid;
    });

    Notification::assertSentTo($owner, NewClientMessageNotification::class);
});

test('owner can customize service packages and addons while client is forbidden', function () {
    $owner = User::factory()->owner()->create();
    $client = User::factory()->create();

    $this->actingAs($client)
        ->postJson('/api/v1/admin/service-packages', [])
        ->assertForbidden();

    $pkgResponse = $this->actingAs($owner)->postJson('/api/v1/admin/service-packages', [
        'name' => 'Paket Custom Gw',
        'base_price' => 2750000,
        'price_type' => ServicePriceType::Fixed->value,
        'estimated_days_min' => 5,
        'estimated_days_max' => 8,
        'features' => ['Desain Custom', 'Free SSL'],
    ]);

    $pkgResponse->assertCreated()
        ->assertJsonPath('data.base_price', 2750000);

    $pkgId = $pkgResponse->json('data.id');

    $this->actingAs($owner)
        ->patchJson("/api/v1/admin/service-packages/{$pkgId}", [
            'base_price' => 3100000,
        ])
        ->assertOk()
        ->assertJsonPath('data.base_price', 3100000);

    $addonResponse = $this->actingAs($owner)->postJson('/api/v1/admin/service-addons', [
        'name' => 'Integrasi WhatsApp',
        'category' => 'integrasi',
        'pricing_mode' => 'fixed',
        'price_value' => 450000,
        'extra_days' => 1,
    ]);

    $addonResponse->assertCreated()
        ->assertJsonPath('data.price_value', 450000);
});
