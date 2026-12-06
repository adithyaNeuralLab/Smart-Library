import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import StarRating from "../components/common/StarRating";
import StatusBadge from "../components/common/StatusBadge";
import BookCard from "../components/books/BookCard";

describe("UI Components", () => {
    it("renders interactive StarRating and fires onChange", () => {
        const onChange = vi.fn();
        render(<StarRating value={3} onChange={onChange} interactive />);
        const fourStar = screen.getByRole("radio", { name: "4 stars" });
        fireEvent.click(fourStar);
        expect(onChange).toHaveBeenCalledWith(4);
    });

    it("renders StatusBadge with formatted label", () => {
        render(<StatusBadge status="overdue" />);
        expect(screen.getByText("Overdue")).toBeInTheDocument();
    });

    it("renders BookCard with Borrow action when copies are available", () => {
        const onBorrow = vi.fn();
        const book = {
            _id: "b1",
            title: "Clean Code",
            author: "Robert Martin",
            category: "Programming",
            rating: 4.8,
            totalCopies: 5,
            availableCopies: 2,
        };
        render(
            <MemoryRouter>
                <BookCard book={book} onBorrow={onBorrow} />
            </MemoryRouter>
        );
        fireEvent.click(screen.getByRole("button", { name: "Borrow" }));
        expect(onBorrow).toHaveBeenCalledWith("b1");
    });

    it("renders Reserve action when no copies are available", () => {
        const onReserve = vi.fn();
        const book = {
            _id: "b2",
            title: "Design Patterns",
            author: "GoF",
            category: "Software Engineering",
            rating: 4.9,
            totalCopies: 2,
            availableCopies: 0,
        };
        render(
            <MemoryRouter>
                <BookCard book={book} onReserve={onReserve} />
            </MemoryRouter>
        );
        fireEvent.click(screen.getByRole("button", { name: "Reserve" }));
        expect(onReserve).toHaveBeenCalledWith("b2");
    });
});
