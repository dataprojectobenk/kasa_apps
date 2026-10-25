<?php

use Illuminate\Support\Facades\Route;

// 1. Root route
Route::get('/', function () {
    return view('app');
});

// 2. SPA Catch-all Route
// Mengarahkan rute halaman ke React SPA dan langsung menolak (404) file statis/bot scan
Route::get('/{any}', function () {
    return view('app');
})->where('any', '^(?!.*api)(?!.*\.(?:css|js|map|png|jpg|jpeg|gif|svg|ico|webp|woff|woff2|ttf|eot|txt|xml|json|env|php|sql|zip|tar|gz)$).*$');