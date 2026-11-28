<?php

use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

test('github contributions endpoint parses public contribution calendar and caches non empty results', function () {
    Cache::flush();
    config()->set('services.github.token', null);
    config()->set('services.github.username', 'saecar');

    Http::preventStrayRequests();

    $calendarHtml = <<<'HTML'
    <table>
      <tbody>
        <tr>
          <td id="contribution-day-component-0-0" data-date="2026-11-26" data-level="2" class="ContributionCalendar-day"></td>
          <td id="contribution-day-component-0-1" data-date="2026-11-27" data-level="0" class="ContributionCalendar-day"></td>
        </tr>
      </tbody>
    </table>
    <tool-tip for="contribution-day-component-0-0">12 contributions on November 26th.</tool-tip>
    <tool-tip for="contribution-day-component-0-1">No contributions on November 27th.</tool-tip>
    HTML;

    Http::fake([
        'https://github.com/users/saecar/contributions' => Http::response($calendarHtml, 200),
    ]);

    $response = $this->getJson('/api/v1/github/contributions');

    $response->assertOk()
        ->assertJsonPath('data.username', 'saecar')
        ->assertJsonPath('data.is_live', true)
        ->assertJsonPath('data.days.0.date', '2026-11-26')
        ->assertJsonPath('data.days.0.count', 12)
        ->assertJsonPath('data.days.1.date', '2026-11-27')
        ->assertJsonPath('data.days.1.count', 0);

    // Second request should read from cache rather than hitting GitHub again.
    $this->getJson('/api/v1/github/contributions')->assertOk();

    Http::assertSentCount(1);
    Http::assertSent(fn (Request $request) => $request->url() === 'https://github.com/users/saecar/contributions');
});

test('github contributions endpoint degrades gracefully without caching when upstream fails', function () {
    Cache::flush();
    config()->set('services.github.token', null);
    config()->set('services.github.username', 'saecar');

    Http::preventStrayRequests();

    Http::fake([
        'https://github.com/users/saecar/contributions' => Http::failedConnection(),
    ]);

    $this->getJson('/api/v1/github/contributions')
        ->assertOk()
        ->assertJsonPath('data.username', 'saecar')
        ->assertJsonPath('data.is_live', false)
        ->assertJsonCount(0, 'data.days');

    expect(Cache::has('github.contributions.saecar'))->toBeFalse();
});
