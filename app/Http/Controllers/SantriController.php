<?php

namespace App\Http\Controllers;

use App\Models\Santri;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class SantriController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = new Santri();
        // cek if search
        if ($request->has("cari")) {
            $user = $user->where('nama', 'like', '%' . $request->cari . '%');
        }
        return response()->json(['status' => true, 'data' => $user->paginate(10)]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'nis' => 'required',
            'nama' => 'required',
        ]);
        $payload = [
            'password' => Hash::make($request->input('password', 1234)),
            'pin' => Hash::make($request->input('pin', 1234))
        ];
        $request->merge($payload);

        $santri = Santri::create($request->all());
        return response()->json(['status' => true, 'pesan' => 'Santri berhasil ditambahkan', 'data' => $santri], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
