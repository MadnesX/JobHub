import {
  DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core';
import { STATUSES } from '../labels.js';
import { Tags } from './JobCard.jsx';

function Candidate({ application, onMove, onDownload }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } =
    useDraggable({ id: application.id, data: { application } });
  const style = transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined;
  const { candidate } = application;

  return (
    <li ref={setNodeRef} style={style} className={isDragging ? 'candidate dragging' : 'candidate'}>
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="handle"
        aria-label={`Mută candidatura: ${candidate.name}`}
        {...listeners}
        {...attributes}
      >
        ⠿ {candidate.name}
      </button>
      <a href={`mailto:${candidate.email}`}>{candidate.email}</a>
      <span>{application.phone}</span>
      <span className="muted">Potrivire: {application.matchScore}%</span>
      {candidate.skills.length > 0 && <Tags items={candidate.skills} />}
      {application.message && <p className="message">{application.message}</p>}
      <button type="button" className="secondary" onClick={() => onDownload(application)}>Descarcă CV</button>
      {application.nextStatuses.map((status) => (
        <button
          type="button"
          key={status}
          className={status === 'rejected' ? 'danger' : ''}
          onClick={() => onMove(application, status)}
        >
          → {STATUSES[status]}
        </button>
      ))}
    </li>
  );
}

function Column({ status, applications, ...actions }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section ref={setNodeRef} className={isOver ? 'column over' : 'column'} aria-label={STATUSES[status]}>
      <h2>{STATUSES[status]} ({applications.length})</h2>
      <ul>
        {applications.map((a) => <Candidate key={a.id} application={a} {...actions} />)}
      </ul>
    </section>
  );
}

/** Vizualizare Kanban: mutare prin drag-and-drop sau din butoane (accesibil de la tastatură). */
export default function KanbanBoard({ applications, onMove, onDownload }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  function handleDragEnd({ active, over }) {
    const { application } = active.data.current;
    if (!over || over.id === application.status) return;
    onMove(application, over.id); // serverul refuză tranzițiile nepermise
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="kanban">
        {Object.keys(STATUSES).map((status) => (
          <Column
            key={status}
            status={status}
            applications={applications.filter((a) => a.status === status)}
            onMove={onMove}
            onDownload={onDownload}
          />
        ))}
      </div>
    </DndContext>
  );
}
