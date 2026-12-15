import React, { useEffect, useState } from "react";
import {Link, useParams} from "react-router-dom";
import { 
    getMyEntries,
    StopTimeEntry,
    DeleteEntry,
    UpdateNote,
    
 } from "./Api/TimeApi";

import { useTimer, formatElapsedSeconds } from "./utils/TimerContext";
import { Card, Container, Alert, Button, Table, InputGroup, Form, Badge} from "react-bootstrap";

export default function TimeEntriesPage(){
    const [entries, setEntries] = useState<any[]>([]);
    const {activeEntry, elapsedSeconds, stop, refresh} = useTimer();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [draft, setDraft] = useState("");

    function toLocal(iso: string) {
        return new Date(iso.endsWith("Z") ? iso : iso + "Z").toLocaleString(); 
    }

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
                        <div className="fs-2 font-monospace text-success">{formatElapsedSeconds(elapsedSeconds)}</div>
                    </Card.Body>
                </Card>
            )}

            {entries.length === 0 && <Alert variant="secondary">no time entries yet</Alert>}
            {entries.length > 0 &&(
            <Table hover responsive className="align-middle" style={{}} >
                <thead>
                    <tr>
                        <th style={{width:"35%"}}>Task</th>
                        <th style={{width:"28%"}}>Note</th>
                        <th>Start</th>
                        <th>End</th>
                        <th>Duration</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {entries.map(entry =>
                        <tr key={entry.id}>
                            <td>{entry.taskTitle}</td>

                            <td style={{minWidth:240}}>
                                {editingId === entry.id ?(
                                    <InputGroup>
                                        <Form.Control value={draft} maxLength={500} autoFocus onChange={e => setDraft(e.target.value)}
                                            onKeyDown={ e => {
                                                if (e.key === "Enter") saveNote(entry.id);
                                                if (e.key === "Escape") setEditingId(null);       
                                        }}/>
                                        <Button variant="success" onClick={() => saveNote(entry.id)}>Save</Button>
                                        <Button variant="outline-secondary" onClick={() => setEditingId(null)}>Cancel</Button>
                                    </InputGroup>
                                ):(
                                    <>
                                        <span className={entry.note ? "" :"text-muted"}>{entry.note || "-"}{" "}</span>
                                        <Button variant="link" size="sm" className="P-0 ms-1" onClick={() => startEdit(entry)}>{entry.note ? "Edit note" : "Add note"}</Button>
                                    </>
                                )}
                            </td>
                                <td className="text-nowrap">{toLocal(entry.startedAtUtc)}</td>
                                <td className="text-nowrap">{entry.endedAtUtc ? toLocal(entry.endedAtUtc) : <Badge bg="success">Running</Badge>}</td>
                                <td className="text-nowrap">{entry.durationMinutes != null ? `${entry.durationMinutes} min`: "-"}</td>
                                
                                <td className="text-end text-nowrap">
                                    {!entry.endedAtUtc && ( 
                                        <Button variant="warning" size="sm" className="me-2" onClick={() => handleStop(entry.id, entry.note)}>Stop</Button>
                                    )} <Button variant="outline-danger" size="sm" onClick={() => handleDelete(entry.id, entry.note)}>Delete</Button> 
                                </td>
                        </tr>
                    )}
                </tbody>

            </Table>)}
        </Container>

    );

}
