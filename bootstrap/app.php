<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\CheckAbilities;
use Laravel\Sanctum\Http\Middleware\CheckForAnyAbility;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        // Baris api: ... diganti dengan callback 'then' agar prefix fleksibel
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
        then: function () {
            // Membaca ROUTE_PREFIX dari .env (jika ada 'kantin', menjadi 'kantin/api')
            $prefix = env('ROUTE_PREFIX')
                ? trim(env('ROUTE_PREFIX'), '/') . '/api'
                : 'api';

            Route::middleware('api')
                ->prefix($prefix)
                ->group(base_path('routes/api.php'));
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'abilities' => CheckAbilities::class,
            'ability' => CheckForAnyAbility::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Mendukung return JSON baik untuk /api/* maupun /kantin/api/*
        $exceptions->shouldRenderJsonWhen(
            fn(Request $request) => $request->is('api/*') || $request->is('*/api/*'),
        );
    })->create();