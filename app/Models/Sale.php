<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    use HasFactory;
    
    // Ini sangat penting agar data bisa disimpan:
    protected $fillable = ['date', 'product_code', 'qty', 'price', 'total'];
}