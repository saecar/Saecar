<?php

use App\Models\Achievement;
use App\Models\Project;
use App\Models\ServicePackage;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('public inertia pages render expected components and props', function () {
    $project = Project::factory()->featured()->create(['slug' => 'demo-portfolio']);
    Achievement::factory()->create();
    ServicePackage::factory()->create();

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('home')
            ->has('featuredProjects', 1)
            ->has('featuredAchievements', 1)
            ->has('packages', 1)
        );

    $this->get('/portfolio')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('portfolio/index')
            ->has('projects.data', 1)
        );

    $this->get("/portfolio/{$project->slug}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('portfolio/show')
            ->where('project.slug', 'demo-portfolio')
        );

    $this->get('/achievements')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('achievements/index')
            ->has('achievements.data', 1)
        );

    $this->get('/services')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('services/index')
            ->has('packages', 1)
        );

    $this->get('/chat')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('chat/index')
            ->where('rooms', [])
        );
});

test('admin inertia dashboard allows owner and blocks guests or clients', function () {
    $client = User::factory()->create();
    $owner = User::factory()->owner()->create();

    $this->get('/admin')->assertRedirect('/chat');

    $this->actingAs($client)
        ->get('/admin')
        ->assertForbidden();

    $this->actingAs($owner)
        ->get('/admin')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->has('options.projectCategories')
        );
});
