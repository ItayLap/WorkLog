import React, { useEffect, useState } from "react";
import{
    CreateTask,
    GetTasks,
    UpdateTask,
    DeleteTask,
    UpdateTaskPriority
} from "./Api/TaskApi" ;

import {Link, useParams} from "react-router-dom";
import Api from "./Api";
import axios from "axios";
import { useTimer, formatElapsedSeconds } from "./utils/TimerContext";
import { formatDuration } from "./utils/FormatDuration";
import { Badge, Button, ButtonGroup, Card, CardBody, CardFooter, Form, InputGroup, ListGroup, Alert, Col, Row} from "react-bootstrap";

import {planOptimalSchedule, ScheduleResult} from "./utils/PlanOptimalSchedule";

export default function ProjectDetailsPage(){
    const {projectId} = useParams();

    const [error, setError] = useState("");
    const [tasks, setTasks] = useState<any[]>([]);
    const [title, setTitle] = useState("");
    const [priority, setPriority] = useState(1);
    const [estimateMinutes, setEstimateMinutes] = useState(0);

    const {activeEntry, elapsedSeconds, start, stop, refresh} = useTimer();

    const [avalibleMinutes, SetAvalibleMinutes] = useState(480); // default 8 hour work day
    const [plan , setPlan] = useState<ScheduleResult | null>(null);
    const [notes, setNotes] = useState<Record<string, string>>({});

    function getNote(taskId:string){
        return notes[taskId]??"";
    }

    //note
    function setNoteFor(taskId: string, value: string){
        setNotes(n => ({...n,[taskId]: value}));
    }

    async function loadTasks() {
        if (!projectId) return;
        try{
            const data = await GetTasks(projectId);
            setTasks(data);
        }catch(error){
            console.error(error);
        }
    }
    useEffect(()=>{
        loadTasks();
    }, [activeEntry?.id])

    async function HandleCreate(e: React.FormEvent) {
        e.preventDefault();
        if (!projectId) {
            return;
        }
        try{
            await CreateTask({ title, priority, estimateMinutes }, projectId);
            setTitle("");
            setEstimateMinutes(0);
            loadTasks();
        }catch(error){
            console.error(error);
        }
    }

    async function HandleDelete(taskId: string) {
        if(!projectId){
            return;
        }
        const shouldDelete = window.confirm("Delete this task?");
        if (shouldDelete) {
            try{
                await DeleteTask(taskId, projectId);
                await loadTasks();
                await refresh();
            }catch(deleteError){
                if (axios.isAxiosError(deleteError)) {
                    setError(deleteError.response?.data?.error ?? "Failed to delete task");
                }
            }
            return;
        }
    }

    async function MoveToTasks(taskId: string, status: number) {
        if (!projectId) {
            return;
        }
        try{
            await UpdateTask(taskId, projectId, status);
            loadTasks();
        }catch(error){
            console.error(error)
        }
    }

    async function HandlePriorityChange(taskId:string, newPriority:number) 
    {
        if(!projectId)return;
        try{
            await UpdateTaskPriority(taskId, projectId, newPriority)
            await loadTasks();
        }catch(error){
            console.log(error);
        }
    }
    async function onStart(taskId: string) {
        try{
            await start(taskId, getNote(taskId) || undefined);
            setNoteFor(taskId, "");

            if (!projectId) {
                return;
            }
            await UpdateTask(taskId, projectId, 1);
        }catch(Error){
            if (axios.isAxiosError(Error)) {
                setError(Error.response?.data?.error ?? "start failed");
            }
            console.log(Error)
        }
    }

    async function onStop(taskId: string ) {
        try{   
            await stop(getNote(taskId).trim() || undefined);
            setNoteFor(taskId, "");
        }catch(Error){
            console.log(Error)
        }
    }

    function handlePlan(){
        const nonCompletedTasks = tasks
        .filter(t => t.status !== 2)
        .map(t =>({
            id: t.id,
            title: t.title,
            estimateMinutes: t.estimateMinutes,
            priority: t.priority,
        }));

        const result = planOptimalSchedule(nonCompletedTasks, avalibleMinutes);
        setPlan(result);
    }

    return(
        <div style={{padding:20}}>
            <h1>Project Tasks</h1>
            <form onSubmit={HandleCreate}>
                <input value={title} placeholder="Task Title" onChange={e=> setTitle(e.target.value)} />
                <input type="number" value={estimateMinutes} placeholder="Estimated task length" onChange={e=> setEstimateMinutes(Number(e.target.value))}/>
                <select value={priority} onChange={e => setPriority(Number(e.target.value))}>
                    <option value={1}>Low</option>
                    <option value={2}>Medium</option>
                    <option value={3}>High</option>
                </select>
                <button type="submit">Create task</button>
            </form>

            <div style={{
                marginTop:20,
                padding: 16,
                border: "1px solid #ddd",
                borderRadius: 8,
                background:"#fafafa",
                maxWidth: 480,
            }}>
                <h3 style={{marginTop:0}}> plan out your tasks</h3>
                <Card className="mb-4" style={{maxWidth: 520}}>
                    <CardBody>
                        <Card.Title className="h6">Plan out your tasks</Card.Title>
                        <InputGroup className="mb-3">
                            <InputGroup.Text>minutes avalible:</InputGroup.Text>
                            <Form.Control type="number" min={0} value={avalibleMinutes} onChange={e => SetAvalibleMinutes(Number(e.target.value))}/>
                            <Button variant="primary" onClick={handlePlan}>Create plan</Button>
                        </InputGroup>
                    
                        {plan && (
                            <>
                                <p className="mb-2">
                                    <strong>Doable tasks:</strong>{plan.selectedTasks.length}
                                    (Used {plan.totalMinutesUsed} out of {plan.remainingMinutes + plan.totalMinutesUsed} min,
                                    {plan.remainingMinutes} minutes left)
                                </p>
                                <ListGroup className = "mb-3">
                                    {plan.selectedTasks.map(t => (
                                        <ListGroup.Item key={t.id} className = "d-flex justify-content-between">
                                            <span>{t.title}</span>
                                            <span className="text-muted">{t.estimateMinutes} min</span>
                                        </ListGroup.Item>
                                    ))}
                                </ListGroup>
                                {plan.skippedTasks.length > 0 &&(
                                    <> 
                                        <p className="mb-2 text-muted"><strong>won't fit:</strong></p>    
                                        <ListGroup className = "mb-3">
                                            {plan.skippedTasks.map(t => (
                                            <ListGroup.Item key={t.id} className = "d-flex justify-content-between">
                                                <span>{t.title}</span>
                                                <span className="text-muted">{t.estimateMinutes} min</span>
                                            </ListGroup.Item>
                                        ))}
                                        </ListGroup>
                                    </>
                                )}
                            </>    
                        )}
                    </CardBody>
                </Card>
            </div>

            {error && (<Alert variant="danger" dismissible onClose={() => setError("")}>{error}</Alert>)}

            <Row className="g-4 mt-1">
                <Col xs={12} md={4}>
                    <Column title="Todo"
                        tasks={tasks.filter(x => x.status === 0)}
                        onMove={MoveToTasks}                    
                        getNote={getNote}
                        setNoteFor={setNoteFor}
                        onStart={onStart}
                        onStop={onStop}
                        onDelete={HandleDelete}
                        activeEntry={activeEntry}
                        elapsedSeconds={elapsedSeconds}
                        onPriorityChange={HandlePriorityChange}
                        />
                </Col>
                <Col xs={12} md={4}>
                    <Column title="In Progress"
                        tasks={tasks.filter(x => x.status === 1)}
                        onMove={MoveToTasks}
                        getNote={getNote}
                        setNoteFor={setNoteFor}
                        onStart={onStart}
                        onStop={onStop}
                        onDelete={HandleDelete}
                        activeEntry={activeEntry}
                        elapsedSeconds={elapsedSeconds}
                        onPriorityChange={HandlePriorityChange}
                    />
                </Col>            
                <Col xs={12} md={4}>
                    <Column title="Done"
                        tasks={tasks.filter(x => x.status === 2)}
                        onMove={MoveToTasks}
                        getNote={getNote}
                        setNoteFor={setNoteFor}
                        onStart={onStart}
                        onStop={onStop}
                        onDelete={HandleDelete}
                        activeEntry={activeEntry}
                        elapsedSeconds={elapsedSeconds}
                        onPriorityChange={HandlePriorityChange}
                    />
                </Col>

            </Row>
        </div>
    );
}

interface ColumnProps{
    title:string;
    tasks: any[];
    getNote:(taskId:string) => string;
    setNoteFor:(taskId: string, value: string) => void;
    onMove: (taskId: string, status: number) => void;
    onStart: (taskId: string) => void
    onStop: (taskId: string) => void
    onDelete: (taskId: string) => void
    activeEntry: { taskItemId: string } | null
    elapsedSeconds: number
    onPriorityChange: (taskId: string, newPriority: number) => void
}

function Column({title, tasks, getNote, setNoteFor, onMove, onStart, onStop, onDelete, activeEntry, elapsedSeconds, onPriorityChange}:ColumnProps) {
    return(
        <div>
            <h2>{title}</h2>
            {tasks.map(task =>{
                const isRunning = activeEntry?.taskItemId === task.id;
                const anotherRunning = !!activeEntry && !isRunning;
                const isTaskDone = task.status == 2;

                const trackedSeconds =(task.trackedSeconds ?? 0) + (isRunning ? elapsedSeconds : 0);
                const estimateSeconds = (task.estimateMinutes ?? 0) * 60;
                const overEstimate = estimateSeconds > 0 && trackedSeconds > estimateSeconds;

                const priorityColors: Record<number, string> = {1:"success", 2:"warning", 3: "danger"};
                const priorityLabels: Record<number, string> = {1:"Low", 2:"Medium", 3:"High"};

                return(
                <Card key={task.id} className="mb-3" style={isRunning ? {
                    border: "2px solid #2e7d32", borderRadius: 6, padding: 8, marginBottom: 8
                } : {marginBottom: 8}}>

                    <Card.Body>
                        <Card.Title>{task.title}</Card.Title>
                        <Badge bg={priorityColors[task.priority] ?? "secondary"}>{priorityLabels[task.priority] ?? "Low"}</Badge>
                    

                        <Card.Text>
                            <small className="text-muted d-block">Estimate: {formatDuration(estimateSeconds)}</small>
                            <small className= {overEstimate ? "text-danger fw-bold" : "text-muted"}>Tracked :<span style={{color: overEstimate ? "#c62828" : undefined}}>{formatDuration(trackedSeconds)}</span></small>
                        </Card.Text>
                        
                        <Form.Select size="sm" className="mb-2" value={task.priority} onChange={e => onPriorityChange(task.id, Number(e.target.value))}>
                            <option value={1}>Low</option>
                            <option value={2}>Medium</option>
                            <option value={3}>High</option>
                        </Form.Select>

                        <ButtonGroup size="sm" className="mb-3 w-100">
                            <Button variant={task.status === 0 ? "outline-primary" : "outline-secondary"} onClick={() => onMove(task.id, 0)}>Todo</Button>
                            <Button variant={task.status === 1 ? "outline-primary" : "outline-secondary"} onClick={() => onMove(task.id, 1)}>In progress</Button>
                            <Button variant={task.status === 2 ? "outline-primary" : "outline-secondary"} onClick={() => onMove(task.id, 2)}>Done</Button>
                        </ButtonGroup>

                        {isRunning ? (
                            <>
                                <div className="fs-4 font-monospace text-success mb-2">
                                    {formatElapsedSeconds(elapsedSeconds)}
                                </div>
                                <InputGroup size = "sm">
                                    <Form.Control type="Text" placeholder="Stop note(Optional)" value={getNote(task.id)} onChange={e => setNoteFor(task.id, e.target.value)}/>
                                    <Button variant="warning" onClick={() => onStop(task.id)}>Pause</Button>
                                </InputGroup>
                            </>
                            ) : (
                                <>
                                    <InputGroup size = "sm">
                                        <Form.Control type="Text" placeholder="Note(Optional)" value={getNote(task.id)} onChange={e => setNoteFor(task.id, e.target.value)}/>
                                        <Button variant="success" onClick={() => onStart(task.id)} disabled={anotherRunning || isTaskDone} title={anotherRunning ? "Another timer is already running" : ""}>
                                            {trackedSeconds > 0 ? "Continue" : "Start"}
                                        </Button>
                                    </InputGroup>
                                </>
                        )}
                    </Card.Body>
                       <CardFooter className="d-flex justify-content-between">
                            <Link to={`/tasks/${task.id}/timeEntries`}>Entries</Link>
                            <Button variant="link" size="sm" className="text-danger p-o" onClick={() => onDelete(task.id)}>Delete</Button>
                       </CardFooter>
                </Card>
                )
            })}
        </div>
    )
}