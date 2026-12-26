<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Models\Book;
use App\Models\BorrowOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use App\Models\BorrowOrderItem;
use App\Http\Resources\OrderResource;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = $user->role === UserRole::Owner
            ? BorrowOrder::query()->with(['borrower', 'items.book.translations'])
            : $user->borrowOrders()->with(['items.book.translations']);

        $orders = $query->latest()->get();

        return response()->json([
            'data' => OrderResource::collection($orders),
        ]);
    }

    public function show(Request $request, BorrowOrder $order): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== UserRole::Owner && $order->borrower_id !== $user->id) {
            return response()->json([
                'message' => 'Forbidden. You cannot view this order.',
            ], 403);
        }

        $order->load(['borrower', 'items.book.translations']);

        return response()->json([
            'data' => OrderResource::make($order),
        ]);
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $data = $request->validated();

        $order = DB::transaction(function () use ($request, $data) {
            $bookIds = array_column($data['items'], 'book_id');
            $books = Book::whereIn('id', $bookIds)->get()->keyBy('id');

            foreach ($data['items'] as $index => $item) {
                $book = $books->get($item['book_id']);

                if ($book->available_quantity < $item['quantity']) {
                    throw ValidationException::withMessages([
                        "items.{$index}.quantity" => [
                            "Not enough stock for book ID {$book->id}. Available: {$book->available_quantity}.",
                        ],
                    ]);
                }
            }

            $order = $request->user()->borrowOrders()->create([
                'status' => OrderStatus::Pending,
                'payment_status' => PaymentStatus::Unpaid,
                'delivery_address' => $data['delivery_address'],
                'payment_method' => $data['payment_method'],
            ]);

            foreach ($data['items'] as $item) {
                $book = $books->get($item['book_id']);

                $orderItem = new BorrowOrderItem([
                    'book_id' => $book->id,
                    'quantity' => $item['quantity'],
                    'return_date' => $item['return_date'],
                ]);
                $orderItem->unit_price = $book->price;
                $order->items()->save($orderItem);
            }

            return $order->load(['borrower', 'items.book.translations']);
        });

        return response()->json([
            'message' => 'Order created successfully',
            'data' => OrderResource::make($order),
        ], 201);
    }

    public function updateStatus(Request $request, BorrowOrder $order): JsonResponse
    {
        if ($request->user()->role !== UserRole::Owner) {
            return response()->json([
                'message' => 'Forbidden. Only the library owner can update order status.',
            ], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::enum(OrderStatus::class)],
        ]);

        $newStatus = OrderStatus::from($validated['status']);

        if (!$order->status->canTransitionTo($newStatus)) {
            return response()->json([
                'message' => "Cannot transition order status from '{$order->status->value}' to '{$newStatus->value}'.",
            ], 422);
        }

        DB::transaction(function () use ($order, $newStatus) {
            if ($newStatus === OrderStatus::Sent) {
                $order->load('items');

                foreach ($order->items as $item) {
                    $book = Book::lockForUpdate()->findOrFail($item->book_id);

                    if ($book->available_quantity < $item->quantity) {
                        throw ValidationException::withMessages([
                            'status' => [
                                "Not enough stock to send book ID {$book->id}. Available: {$book->available_quantity}, Requested: {$item->quantity}.",
                            ],
                        ]);
                    }

                    $book->decrement('available_quantity', $item->quantity);
                }
            }

            $order->update(['status' => $newStatus]);
        });

        return response()->json([
            'message' => 'Order status updated successfully',
            'data' => OrderResource::make($order->fresh(['borrower', 'items.book.translations'])),
        ]);
    }

    public function updatePaymentStatus(Request $request, BorrowOrder $order): JsonResponse
    {
        if ($request->user()->role !== UserRole::Owner) {
            return response()->json([
                'message' => 'Forbidden. Only the library owner can update payment status.',
            ], 403);
        }

        $validated = $request->validate([
            'payment_status' => ['required', Rule::enum(PaymentStatus::class)],
        ]);

        $order->update([
            'payment_status' => PaymentStatus::from($validated['payment_status']),
        ]);

        return response()->json([
            'message' => 'Payment status updated successfully',
            'data' => OrderResource::make($order->fresh(['borrower', 'items.book.translations'])),
        ]);
    }
    public function returnItem(Request $request, BorrowOrder $order, BorrowOrderItem $item): JsonResponse
    {
        if ($request->user()->role !== UserRole::Owner) {
            return response()->json([
                'message' => 'Forbidden. Only the library owner can mark items as returned.',
            ], 403);
        }

        if ($item->order_id !== $order->id) {
            return response()->json([
                'message' => 'This item does not belong to the specified order.',
            ], 404);
        }

        if (! in_array($order->status, [OrderStatus::Sent, OrderStatus::Received], true)) {
            return response()->json([
                'message' => 'Only items from sent or received orders can be returned.',
            ], 422);
        }

        DB::transaction(function () use ($item) {
            $lockedItem = BorrowOrderItem::lockForUpdate()->findOrFail($item->id);

            if ($lockedItem->returned_at !== null) {
                throw ValidationException::withMessages([
                    'item' => ['This book item has already been returned.'],
                ]);
            }

            $book = Book::lockForUpdate()->findOrFail($lockedItem->book_id);
            $book->increment('available_quantity', $lockedItem->quantity);

            $lockedItem->returned_at = now();
            $lockedItem->save();
        });

        return response()->json([
            'message' => 'Book returned and stock restored successfully',
            'data' => OrderResource::make($order->fresh(['borrower', 'items.book.translations'])),
        ]);
    }
}
