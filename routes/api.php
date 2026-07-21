<?php

use App\Http\Controllers\ProdukController;
use App\Http\Controllers\SantriController;
use App\Http\Controllers\UserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');


Route::controller(UserController::class)->group(function () {
    Route::post('admin/login', 'login');
    Route::get('admin/logout', 'logout');

});

Route::middleware('auth:sanctum')->group(function () {
    Route::prefix('admin')->group(function () {
        Route::controller(UserController::class)->group(function () {
            Route::get('user', 'index');
            Route::post('user', 'store');
            Route::patch('update/{id}', 'update');
            Route::delete('delete/{id}', 'destroy');
        });
    });
    Route::prefix('santri')->group(function () {
        Route::controller(SantriController::class)->group(function(){
            Route::get('/','index');
            Route::post('/','store');
            Route::patch('/update/{id}','update');
            Route::delete('/delete/{id}','destroy');
        });
    });

    Route::prefix('produk')->group(function(){
        Route::controller(ProdukController::class)->group(function () {
            Route::get('/','index');
            Route::post('/','store');
            Route::patch('/update/{id}','update');
            Route::delete('/delete/{id}','destroy');
        });
    });

});
