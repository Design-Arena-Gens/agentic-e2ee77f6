"use client";

import { useMemo, useState } from "react";
import { differenceInCalendarDays, format } from "date-fns";
import type { BiosimilarUpdate } from "@/lib/news";
import type { CompanySource } from "@/lib/sources";
import {
  SOP_CATEGORIES,
  SOP_CATEGORY_ORDER,
  type SopCategoryId,
} from "@/lib/sop";
import styles from "./news-dashboard.module.css";

interface NewsDashboardProps {
  updates: BiosimilarUpdate[];
  sources: CompanySource[];
  generatedAt: string;
}

const TIMEFRAMES = [30, 60, 90];

const formatIsoDate = (value: string) => {
  try {
    return format(new Date(value), "MMM d, yyyy 'at' HH:mm");
  } catch {
    return value;
  }
};

const getCategoryMeta = (id: SopCategoryId) =>
  SOP_CATEGORIES.find((category) => category.id === id)!;

export function NewsDashboard({
  updates,
  sources,
  generatedAt,
}: NewsDashboardProps) {
  const [timeframe, setTimeframe] = useState(TIMEFRAMES[0]);
  const [companyFilters, setCompanyFilters] = useState<string[]>([]);
  const [categoryFilters, setCategoryFilters] = useState<SopCategoryId[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const activeCompanyCount =
    companyFilters.length > 0 ? companyFilters.length : sources.length;

  const sourceById = useMemo(() => {
    const map = new Map<string, CompanySource>();
    sources.forEach((source) => map.set(source.id, source));
    return map;
  }, [sources]);

  const filteredUpdates = useMemo(() => {
    const now = new Date();
    const query = searchTerm.trim().toLowerCase();

    return updates.filter((update) => {
      const publishedDate = new Date(update.publishedAt);
      const recency = differenceInCalendarDays(now, publishedDate);

      if (Number.isNaN(recency) || recency > timeframe) {
        return false;
      }

      if (
        companyFilters.length > 0 &&
        !companyFilters.includes(update.sourceId)
      ) {
        return false;
      }

      if (
        categoryFilters.length > 0 &&
        !categoryFilters.includes(update.sopCategory)
      ) {
        return false;
      }

      if (query.length > 0) {
        const haystack = `${update.title} ${update.summary}`.toLowerCase();
        return haystack.includes(query);
      }

      return true;
    });
  }, [updates, timeframe, companyFilters, categoryFilters, searchTerm]);

  const groupedByCategory = useMemo(() => {
    const buckets = new Map<SopCategoryId, BiosimilarUpdate[]>();

    filteredUpdates.forEach((update) => {
      const existing = buckets.get(update.sopCategory) ?? [];
      existing.push(update);
      buckets.set(update.sopCategory, existing);
    });

    return SOP_CATEGORY_ORDER.map((categoryId) => {
      const meta = getCategoryMeta(categoryId);
      const items = (buckets.get(categoryId) ?? []).sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      );

      return {
        ...meta,
        items,
      };
    }).filter((group) => group.items.length > 0);
  }, [filteredUpdates]);

  const resetFilters = () => {
    setCompanyFilters([]);
    setCategoryFilters([]);
    setTimeframe(TIMEFRAMES[0]);
    setSearchTerm("");
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1>Biosimilar Intelligence Monitor</h1>
          <p className={styles.subtitle}>
            Aggregated statements and press releases from leading biosimilar
            manufacturers with SOP-ready categorisation.
          </p>
        </div>
        <div className={styles.meta}>
          <span>
            Sources monitored: <strong>{sources.length}</strong>
          </span>
          <span>
            Last refreshed: <strong>{formatIsoDate(generatedAt)}</strong>
          </span>
        </div>
      </header>

      <section className={styles.controls}>
        <div className={styles.controlGroup}>
          <label htmlFor="timeframe">Recency window</label>
          <select
            id="timeframe"
            value={timeframe}
            onChange={(event) => setTimeframe(Number(event.target.value))}
          >
            {TIMEFRAMES.map((value) => (
              <option key={value} value={value}>
                Last {value} days
              </option>
            ))}
          </select>
        </div>

        <div className={styles.controlGroup}>
          <label htmlFor="search">Keyword filter</label>
          <input
            id="search"
            type="search"
            placeholder="Search within titles and summaries"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className={styles.controlGroup}>
          <label>Companies</label>
          <div className={styles.checkboxGrid}>
            {sources.map((source) => (
              <label key={source.id} className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={companyFilters.includes(source.id)}
                  onChange={(event) => {
                    setCompanyFilters((prev) => {
                      if (event.target.checked) {
                        return [...prev, source.id];
                      }
                      return prev.filter((value) => value !== source.id);
                    });
                  }}
                />
                <span>{source.company}</span>
              </label>
            ))}
          </div>
        </div>

        <div className={styles.controlGroup}>
          <label>SOP categories</label>
          <div className={styles.checkboxGrid}>
            {SOP_CATEGORIES.map((category) => (
              <label key={category.id} className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={categoryFilters.includes(category.id)}
                  onChange={(event) => {
                    setCategoryFilters((prev) => {
                      if (event.target.checked) {
                        return [...prev, category.id];
                      }
                      return prev.filter((value) => value !== category.id);
                    });
                  }}
                />
                <span>{category.label}</span>
              </label>
            ))}
          </div>
        </div>

        <button className={styles.resetButton} onClick={resetFilters}>
          Reset filters
        </button>
      </section>

      <section className={styles.summaryRow}>
        <div>
          <h2>Active SOP queues</h2>
          <p>
            {filteredUpdates.length} recent update
            {filteredUpdates.length === 1 ? "" : "s"} requiring monitoring
            across {activeCompanyCount} compan
            {activeCompanyCount === 1 ? "y" : "ies"}.
          </p>
        </div>
        <div className={styles.legend}>
          {SOP_CATEGORY_ORDER.map((categoryId) => {
            const meta = getCategoryMeta(categoryId);
            return (
              <span key={categoryId} className={styles.legendItem}>
                <span className={styles.badge} data-category={categoryId}>
                  {meta.label}
                </span>
              </span>
            );
          })}
        </div>
      </section>

      {groupedByCategory.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>No biosimilar updates in the selected window.</h3>
          <p>Broaden your filters or adjust the timeframe to see more items.</p>
        </div>
      ) : (
        groupedByCategory.map((group) => (
          <section key={group.id} className={styles.categorySection}>
            <header className={styles.categoryHeader}>
              <h3>
                <span className={styles.badge} data-category={group.id}>
                  {group.label}
                </span>
                <span>{group.items.length} item{group.items.length === 1 ? "" : "s"}</span>
              </h3>
              <p>{group.description}</p>
            </header>
            <div className={styles.cardGrid}>
              {group.items.map((update) => {
                const sourceMeta = sourceById.get(update.sourceId);
                const publishedLabel = formatIsoDate(update.publishedAt);

                return (
                  <article key={update.id} className={styles.card}>
                    <div className={styles.cardHeader}>
                      <a
                        href={update.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <h4>{update.title}</h4>
                      </a>
                      <div className={styles.cardBadges}>
                        <span className={styles.badge} data-category={update.sopCategory}>
                          {getCategoryMeta(update.sopCategory).label}
                        </span>
                        <span className={styles.badge} data-variant="secondary">
                          {update.statementType}
                        </span>
                        <span className={styles.badge} data-variant="outline">
                          {update.company}
                        </span>
                      </div>
                    </div>
                    <p className={styles.summary}>{update.summary}</p>
                    <footer className={styles.cardFooter}>
                      <div>
                        <span className={styles.footerLabel}>Published</span>
                        <span>{publishedLabel}</span>
                      </div>
                      <div>
                        <span className={styles.footerLabel}>Source</span>
                        <span>{update.sourceLabel}</span>
                      </div>
                      {sourceMeta?.focus && (
                        <div className={styles.sourceFocus}>
                          <span className={styles.footerLabel}>Focus</span>
                          <span>{sourceMeta.focus}</span>
                        </div>
                      )}
                    </footer>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
