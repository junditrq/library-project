<?php

namespace App\Http\Resources;

use DateTimeInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderItemResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'book_id' => $this->book_id,
            'quantity' => $this->quantity,
            'unit_price' => $this->unit_price,
            'subtotal' => number_format($this->quantity * (float) $this->unit_price, 2, '.', ''),
            'return_date' => $this->return_date instanceof DateTimeInterface
                ? $this->return_date->format('Y-m-d')
                : $this->return_date,
            'returned_at' => $this->returned_at instanceof DateTimeInterface
                ? $this->returned_at->format('Y-m-d H:i:s')
                : $this->returned_at,
            'book' => BookResource::make($this->whenLoaded('book')),
        ];
    }
}
