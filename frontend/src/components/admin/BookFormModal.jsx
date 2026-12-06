import { useState } from "react";
import ModalDialog from "../common/ModalDialog";
import { BOOK_CATEGORIES } from "../../constants/categories";

const buildInitialForm = (editingBook) => {
    if (!editingBook) {
        return {
            title: "",
            author: "",
            category: "",
            description: "",
            isbn: "",
            publishedYear: "",
            price: "",
            rating: "",
            totalCopies: "1",
            availableCopies: "1",
            image: "",
        };
    }

    return {
        title: editingBook.title || "",
        author: editingBook.author || "",
        category: editingBook.category || "",
        description: editingBook.description || "",
        isbn: editingBook.isbn || "",
        publishedYear: editingBook.publishedYear ?? "",
        price: editingBook.price ?? "",
        rating: editingBook.rating ?? "",
        totalCopies: editingBook.totalCopies ?? 1,
        availableCopies: editingBook.availableCopies ?? 1,
        image: editingBook.image || "",
    };
};

const BookFormModal = ({ open, editingBook, saving, onClose, onSubmit }) => {
    const [formData, setFormData] = useState(() => buildInitialForm(editingBook));

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        const payload = {
            title: formData.title.trim(),
            author: formData.author.trim(),
            category: formData.category,
            description: formData.description.trim(),
            isbn: formData.isbn.trim(),
            image: formData.image.trim(),
            totalCopies: Number(formData.totalCopies) || 1,
        };

        if (formData.publishedYear !== "") payload.publishedYear = Number(formData.publishedYear);
        if (formData.price !== "") payload.price = Number(formData.price);
        if (formData.rating !== "") payload.rating = Number(formData.rating);
        if (editingBook && formData.availableCopies !== "") {
            payload.availableCopies = Number(formData.availableCopies);
        }

        onSubmit(payload);
    };

    return (
        <ModalDialog
            open={open}
            onClose={onClose}
            title={editingBook ? "Edit Book" : "Add New Book"}
        >
            <form onSubmit={handleFormSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Title *</label>
                        <input
                            type="text"
                            name="title"
                            required
                            autoFocus
                            value={formData.title}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Author *</label>
                        <input
                            type="text"
                            name="author"
                            required
                            value={formData.author}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Category *</label>
                        <select
                            name="category"
                            required
                            value={formData.category}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                        >
                            <option value="">Select category</option>
                            {BOOK_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">ISBN</label>
                        <input
                            type="text"
                            name="isbn"
                            value={formData.isbn}
                            onChange={handleChange}
                            placeholder="Optional ISBN-13"
                            className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                        <label className="block text-xs font-medium mb-1">Year</label>
                        <input
                            type="number"
                            name="publishedYear"
                            min={1000}
                            max={2100}
                            value={formData.publishedYear}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium mb-1">Price (₹)</label>
                        <input
                            type="number"
                            name="price"
                            min={0}
                            value={formData.price}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium mb-1">Rating (0–5)</label>
                        <input
                            type="number"
                            name="rating"
                            min={0}
                            max={5}
                            step="0.1"
                            value={formData.rating}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium mb-1">Total Copies *</label>
                        <input
                            type="number"
                            name="totalCopies"
                            min={1}
                            required
                            value={formData.totalCopies}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                        />
                    </div>
                </div>

                {editingBook && (
                    <div>
                        <label className="block text-sm font-medium mb-1">Available Copies</label>
                        <input
                            type="number"
                            name="availableCopies"
                            min={0}
                            max={Number(formData.totalCopies) || 9999}
                            value={formData.availableCopies}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                        />
                    </div>
                )}

                <div>
                    <label className="block text-sm font-medium mb-1">Cover Image URL</label>
                    <input
                        type="url"
                        name="image"
                        value={formData.image}
                        onChange={handleChange}
                        placeholder="https://images.unsplash.com/..."
                        className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                        name="description"
                        rows={3}
                        value={formData.description}
                        onChange={handleChange}
                        className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="px-4 py-2 rounded-xl border sl-border text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-5 py-2 rounded-xl text-sm font-semibold"
                    >
                        {saving ? "Saving..." : editingBook ? "Update Book" : "Add Book"}
                    </button>
                </div>
            </form>
        </ModalDialog>
    );
};

export default BookFormModal;
