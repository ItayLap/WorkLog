import React, { useEffect, useState } from "react";
import {Link, useParams} from "react-router-dom";
import { 
    getMyEntries,
    StopTimeEntry,
    DeleteEntry,
    UpdateNote,
    
 } from "./Api/TimeApi";

import { useTimer, formatElapsedSeconds } from "./utils/TimerContext";
import { Card, Container, Alert, Button, Table} from "react-bootstrap";

export default function TimeEntriesPage(){
    const [entries, setEntries] = useState<any[]>([]);
    const {activeEntry, elapsedSeconds, stop, refresh} = useTimer();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [draft, setDraft] = useState("");

    async function loadEntries() {
        try{
            const data = await getMyEntries();
            setEntries(data);
        }catch(error){
            console.error(error);
        }
    }

    async function handleStop(id: string, note:string) {
        try{
            if(activeEntry?.id === id){
                await stop();
            }else{
                await StopTimeEntry({}, id)
            }
            await UpdateNote(id, note);
            await loadEntries();
            await refresh();
        }catch(error){
            console.error(error);
        }
    }

    async function handleDelete(id: string, note:string) {
        try{
            if (!entries.find(x => x.id === id)?.endedAtUtc) {
                await handleStop(id, note);
            }
            await DeleteEntry(id);
            await loadEntries();
            await refresh();
        }catch(error){
            console.error(error);
        }
    }

    async function saveNote(id: string) {
        try{
            await UpdateNote(id, draft);
            setEditingId(null);
            await loadEntries();
            await refresh();
        }catch(error){
            console.error(error);
        }
    }

    function startEdit(entry : any){
        setEditingId(entry.id);
        setDraft(entry.note ?? "");
    }

    useEffect(()=>{
        loadEntries();
        refresh();
    },[])
 
    return(
        <Container fluid className="py-4">
            <h1 className="h3 mb-4">Time Entries</h1>
            {activeEntry &&(
                <Card border="success" className="mb-4" style={{maxWidth: 420}}>
                    <Card.Body>
                        <Card.Title>{activeEntry.taskTitle}</Card.Title>
                        <div className="fs-2 font-monospace text-success">{formatElapsedSeconds(elapsedSeconds)}{formatElapsedSeconds(elapsedSeconds)}</div>
                    </Card.Body>
                </Card>
            )}

            {entries.length === 0 && <Alert variant="secondary">no time entries yet</Alert>}
            <Table>
                <thead>
                    <tr>
                        <th>Task</th>
                        <th>Note</th>
                        <th>Start</th>
                        <th>End</th>
                        <th>Duration</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {entries.map(entry =>
                        <tr key={entry.id}>
                            {/* <td>Task: {entry.taskTitle}</td> /////////////////////////////continue with <table></table> */}
                            {editingId === entry.id ?(
                                <p>
                                    <input value={draft} maxLength={500} autoFocus onChange={e => setDraft(e.target.value)}
                                        onKeyDown={ e => {
                                            if (e.key === "Enter") saveNote(entry.id);
                                            if (e.key === "Escape") setEditingId(null);       
                                    }}/>
                                    <Button onClick={() => saveNote(entry.id)}>Save</Button>
                                    <Button onClick={() => setEditingId(null)}>Cancel</Button>

                                </p>
                            ):(
                                <p>Note: {entry.note || "-"}{" "}
                                <button onClick={() => startEdit(entry)}>{entry.note ? "Edit note" : "Add note"}</button></p>
                            )}
                            <p>Start: {new Date(entry.startedAtUtc.endsWith("Z") ? entry.startedAtUtc : entry.startedAtUtc + "Z").toLocaleString()}</p>
                            <p>End: {entry.endedAtUtc ? new Date(entry.endedAtUtc.endsWith("Z") ? entry.endedAtUtc : entry.endedAtUtc + "Z").toLocaleString() : "Not done"}</p>
                            <p>Duration: {entry.durationMinutes != null ? `${entry.durationMinutes} min` : "Running"}</p>
                            {!entry.endedAtUtc && (<button onClick={() => handleStop(entry.id, entry.note )}>Stop</button>)}
                            <button onClick={() => handleDelete(entry.id, entry.note)}>Delete entry</button>
                        </tr>
                    )}
                </tbody>

            </Table>
        </Container>

    );

}
