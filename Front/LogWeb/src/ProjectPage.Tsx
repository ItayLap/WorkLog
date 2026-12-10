import React, { useEffect, useState } from "react";
import{
    CreateProject,
    DeleteProject,
    GetProjects
} from "./Api/ProjectApi" ;

import {Link} from "react-router-dom";
import { create } from "axios";
import axios  from "axios";
import { Button, Card, Container, Form, InputGroup, Alert, Row, Col, CardBody} from "react-bootstrap";

export default function ProjectPage(){

    const [error, setError] = useState("");

    const [projects, setProjects] = useState<any[]>([]);

    const [name, setName] = useState("");

    async function loadProjects() {
        try{
            const data = await GetProjects();
            setProjects(data);
        }catch(error){
            console.error(error);
        }
    }

    useEffect(() =>{
        loadProjects();
    }, []);

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault();
        try{
            await CreateProject({name});
            setName("");
            loadProjects();
        }catch(error){
            console.error(error);
        }
    }

    async function handleDelete(id: string) {
        const shouldDelete = window.confirm(
            "Delete this Project?"
        );
        if (shouldDelete) {
            try{
                await DeleteProject(id);
                loadProjects();
            }catch(deleteError){
                if (axios.isAxiosError(deleteError)) {
                    setError(
                        deleteError.response?.data?.error ?? "Failed to delete Project"
                    );
                }
            }
        }
        return;
    }

    return(
        <Container className="py-4">
            <div>
                <h1 className="h3 mb-1">projects</h1>
                <p className="text-muted mb-0">Create and manage your WorkLog projects</p>
            </div>
            <Form onSubmit={handleCreate} className="mb-4" style={{maxWidth:480}}>
                <InputGroup>
                    <Form.Control placeholder="Project name" value={name} onChange={e => setName(e.target.value)}/>
                    <Button type="submit" variant="primary">Create</Button>
                </InputGroup>
            </Form>
            {error &&(<Alert variant="danger" dismissible onClose={() => setError("")}>{error}</Alert>)}

            {projects.length === 0 &&(
                <Alert variant="secondary">No projects yet. Create tthe first one above</Alert>
            )}

            <Row xs={1} md={2} lg={3} className="g-3">
                {projects.map(project =>(
                    <Col key={project.id}>
                        <Card className="h-100">
                            <Card.Body>
                                <Card.Title className="h5 p-3">{project.name}</Card.Title>
                            </Card.Body>
                            <Card.Footer className="d-flex justify-content-between align-items-center bg-transparent">
                                <Link to={`/projects/${project.id}`}>Open project</Link>
                                <Button variant="link" size="sm" className="text-danger p-0" onClick={() => handleDelete(project.id)}>Delete project</Button>
                            </Card.Footer>
                        </Card>
                    </Col>
                ))}
            </Row>
        </Container>
    );
}
