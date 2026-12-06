import { Search } from "lucide-react";
import { BOOK_CATEGORIES } from "../../constants/categories";

const BookFilters = ({
    search,
    onSearchChange,
    category,
    onCategoryChange,
    minRating,
    onMinRatingChange,
    sort,
    onSortChange,
    availableOnly,
    onAvailableOnlyChange,
    onSubmit,
    onReset,
}) => {
    return (
        <section aria-label="Book filters" className="sl-card rounded-2xl p-5 mb-8 shadow-sm">
            <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                <div className="md:col-span-4 relative">
                    <Search
                        size={18}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 sl-text-muted"
                        aria-hidden="true"
                    />
                    <input
                        id="filter-search"
                        name="search"
                        type="search"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search title, author, or ISBN..."
                        aria-label="Search books"
                        className="sl-input w-full rounded-xl py-2.5 pl-10 pr-3 text-sm"
                    />
                </div>

                <div className="md:col-span-3">
                    <select
                        id="filter-category"
                        name="category"
                        value={category}
                        onChange={(e) => onCategoryChange(e.target.value)}
                        aria-label="Filter by category"
                        className="sl-input w-full rounded-xl px-3 py-2.5 text-sm"
                    >
                        <option value="">All Categories</option>
                        {BOOK_CATEGORIES.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="md:col-span-2">
                    <select
                        id="filter-min-rating"
                        name="minRating"
                        value={minRating}
                        onChange={(e) => onMinRatingChange(e.target.value)}
                        aria-label="Minimum rating"
                        className="sl-input w-full rounded-xl px-3 py-2.5 text-sm"
                    >
                        <option value="">Any Rating</option>
                        <option value="4.5">4.5+ Stars</option>
                        <option value="4">4.0+ Stars</option>
                        <option value="3.5">3.5+ Stars</option>
                        <option value="3">3.0+ Stars</option>
                    </select>
                </div>

                <div className="md:col-span-3">
                    <select
                        id="filter-sort"
                        name="sort"
                        value={sort}
                        onChange={(e) => onSortChange(e.target.value)}
                        aria-label="Sort books"
                        className="sl-input w-full rounded-xl px-3 py-2.5 text-sm"
                    >
                        <option value="newest">Newest Added</option>
                        <option value="rating">Highest Rated</option>
                        <option value="title">Title (A–Z)</option>
                        <option value="available">Most Available</option>
                    </select>
                </div>

                <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                        <input
                            id="filter-available"
                            name="availableOnly"
                            type="checkbox"
                            checked={availableOnly}
                            onChange={(e) => onAvailableOnlyChange(e.target.checked)}
                            className="rounded border-slate-300 text-blue-600"
                        />
                        <span>Show available copies only</span>
                    </label>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onReset}
                            className="px-4 py-2 rounded-xl border sl-border text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                            Reset
                        </button>
                        <button
                            type="submit"
                            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-sm font-semibold transition"
                        >
                            Apply Filters
                        </button>
                    </div>
                </div>
            </form>
        </section>
    );
};

export default BookFilters;
