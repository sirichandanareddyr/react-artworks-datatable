import { useState } from 'react';
import ArtworkTable from './components/ArtworkTable';
import './App.css'

export default function App() {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  return (
    <div className="container">
      <div className="panel" style={{ marginTop: 16 }}>
        <ArtworkTable
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
        />
      </div>
    </div>
  );
}
