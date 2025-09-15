import { useEffect, useMemo, useRef, useState } from 'react';
import { DataTable } from 'primereact/datatable';
import type { DataTablePageEvent } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { OverlayPanel } from 'primereact/overlaypanel';
import type { Artwork } from '../types';
import { fetchArtworks } from '../api/artic';

export default function ArtworkTable({
  selectedIds,
  setSelectedIds
}: {
  selectedIds: Set<number>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<number>>>;
}) {

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(12);
  const [totalRecords, setTotalRecords] = useState(0);
  const [rows, setRows] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);
  const opRef = useRef<OverlayPanel | null>(null);
  const [bulkTarget, setBulkTarget] = useState<number | null>(null);
  const [blockedIds, setBlockedIds] = useState<Set<number>>(new Set());

  // fetch a page
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchArtworks(page, rowsPerPage)
      .then(pkt => {
        if (!alive) return;
        setRows(pkt.data);
        setTotalRecords(pkt.pagination.total);
      })
      .catch(err => {
        console.error(err);
        setRows([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [page, rowsPerPage]);

  useEffect(() => {
    if (!bulkTarget) return;
    const need = Math.max(0, Math.min(bulkTarget, totalRecords || bulkTarget) - selectedIds.size);
    if (need === 0 || rows.length === 0) return;

    const candidates = rows.filter(
      r => !selectedIds.has(r.id) && !blockedIds.has(r.id)
    );
    if (candidates.length === 0) return;

    const pick = candidates.slice(0, need);
    if (pick.length > 0) {
      syncSelectionFromPage([...pageSelection, ...pick]);
    }
  }, [rows, bulkTarget, totalRecords]);

  const pageSelection: Artwork[] = useMemo(
    () => rows.filter(r => selectedIds.has(r.id)),
    [rows, selectedIds]
  );

  function submitBulkSelect(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const n = Number(fd.get('bulkCount') ?? 0);
    if (!Number.isFinite(n) || n < 1) return;

    const clamped = Math.min(n, totalRecords || n);
    setBulkTarget(clamped);

    // try to fill from current page immediately
    const need = Math.max(0, clamped - selectedIds.size);
    if (need > 0) {
      const candidates = rows.filter(r => !selectedIds.has(r.id) && !blockedIds.has(r.id));
      const pick = candidates.slice(0, need);
      if (pick.length > 0) syncSelectionFromPage([...pageSelection, ...pick]);
    }
    opRef.current?.hide();
  }

  // paging
  function onPage(e: DataTablePageEvent) {
    const nextPage = Math.floor(e.first / e.rows) + 1;
    setRowsPerPage(e.rows);
    setPage(nextPage);
  }

  // selection sync for the current page
  function syncSelectionFromPage(nextSelection: Artwork[]) {
    const nextIdsSet = new Set(nextSelection.map(s => s.id));
    const prevIdsSet = new Set(pageSelection.map(s => s.id));

    const removedOnThisPage = rows
      .filter(r => prevIdsSet.has(r.id) && !nextIdsSet.has(r.id))
      .map(r => r.id);

    const addedOnThisPage = rows
      .filter(r => !prevIdsSet.has(r.id) && nextIdsSet.has(r.id))
      .map(r => r.id);

    setBlockedIds(prev => {
      const next = new Set(prev);
      removedOnThisPage.forEach(id => next.add(id));
      addedOnThisPage.forEach(id => next.delete(id));
      return next;
    });

    // update ids for this page only
    setSelectedIds(prev => {
      const next = new Set(prev);
      const currentPageIds = rows.map(r => r.id);
      for (const id of currentPageIds) next.delete(id);
      for (const row of nextSelection) next.add(row.id);
      return next;
    });
  }

  // custom header for the checkbox column chevron that opens overlay
  const checkboxHeader = (
    <div className="selhdr">
        <div className='chevron-btn'>
            <button
                type="button"
                className="chevbtn"
                aria-label="Bulk select"
                onClick={(e) => opRef.current?.toggle(e)}
            >
                <i className="pi pi-chevron-down" />
            </button>
        </div>
      <OverlayPanel ref={opRef}>
        <form onSubmit={submitBulkSelect} style={{ display: 'grid', gap: 8, minWidth: 220 }}>
          <input
            type="number"
            name="bulkCount"
            min={1}
            placeholder="Select rows…"
            defaultValue=''
            style={{ padding: 8, borderRadius: 8, border: '1px solid #d1d5db' }}
          />
          <button type="submit" className="p-button p-component p-button-sm">
            <span className="p-button-label">submit</span>
          </button>
        </form>
      </OverlayPanel>
    </div>
  );

  return (
    <DataTable
      value={rows}
      loading={loading}
      paginator
      lazy
      rows={rowsPerPage}
      totalRecords={totalRecords}
      first={(page - 1) * rowsPerPage}
      onPage={onPage}
      dataKey="id"
      selectionMode="checkbox"
      selection={pageSelection}
      onSelectionChange={(e) => syncSelectionFromPage((e.value as Artwork[]) || [])}
      paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
      rowsPerPageOptions={[12, 24, 48]}
      tableStyle={{ minWidth: '60rem' }}
      emptyMessage="No artworks found"
      selectionPageOnly
    >
      <Column selectionMode="multiple" header={checkboxHeader} headerStyle={{ width: '3.5rem' }} />
      <Column field="title" header="Title" />
      <Column field="place_of_origin" header="Origin" />
      <Column field="artist_display" header="Artist" />
      <Column field="inscriptions" header="Inscriptions" />
      <Column field="date_start" header="Start" />
      <Column field="date_end" header="End" />
    </DataTable>
  );
}
