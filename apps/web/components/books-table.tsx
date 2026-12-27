"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import { BookDetailsDialog } from "@/components/book-details-dialog";
import { ClickableTableRow } from "@/components/clickable-table-row";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Book } from "@/lib/dal";

export function BooksTable({ books }: { books: Book[] }) {
  const t = useTranslations("Books");
  const format = useFormatter();
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const selectedBook =
    books.find((book) => book.id === selectedBookId) ?? null;

  function formatPrice(value: string) {
    const price = Number(value);
    if (!Number.isFinite(price)) {
      return value;
    }

    return format.number(price, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return (
    <>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("columns.title")}</TableHead>
              <TableHead>{t("columns.author")}</TableHead>
              <TableHead>{t("columns.category")}</TableHead>
              <TableHead>{t("columns.quantity")}</TableHead>
              <TableHead>{t("columns.price")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {books.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              books.map((book) => {
                const title = book.title ?? t("untitledBook");

                return (
                  <ClickableTableRow
                    key={book.id}
                    label={t("actions.openDetails", { title })}
                    onActivate={() => setSelectedBookId(book.id)}
                  >
                    <TableCell className="font-medium">{title}</TableCell>
                    <TableCell>
                      {book.authorName ?? t("unknownAuthor")}
                    </TableCell>
                    <TableCell>
                      {book.categoryName ?? t("uncategorized")}
                    </TableCell>
                    <TableCell>
                      <span dir="ltr" className="tabular-nums">
                        {format.number(book.availableQuantity)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span dir="ltr" className="tabular-nums">
                        {formatPrice(book.price)}
                      </span>
                    </TableCell>
                  </ClickableTableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <BookDetailsDialog
        book={selectedBook}
        open={selectedBook !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedBookId(null);
          }
        }}
      />
    </>
  );
}
