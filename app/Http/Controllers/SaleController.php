<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use Illuminate\Http\Request;

class SaleController extends Controller
{
    public function index() {
        return response()->json(Sale::orderBy('date', 'asc')->get());
    }

    public function store(Request $request) {
        $request->validate([
            'sales' => 'required|array',
        ]);
        
        Sale::insert($request->sales);
        return response()->json(['message' => 'Data berhasil disimpan']);
    }

    public function update(Request $request, $id) {
        $sale = Sale::findOrFail($id);
        $sale->update($request->all());
        return response()->json($sale);
    }

    public function destroy($id) {
        Sale::findOrFail($id)->delete();
        return response()->json(['message' => 'Dihapus']);
    }
}