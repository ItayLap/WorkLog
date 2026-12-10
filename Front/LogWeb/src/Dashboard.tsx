import { Link, useNavigate } from "react-router-dom";
import { Form, Button, Card, Container, Badge} from "react-bootstrap";
import { getRoleFromToken } from "./utils/auth";
import { Navigate } from "react-router-dom";

export default function DashboardPage(){
    const role = getRoleFromToken();
    const isAdmin = role === "Admin" || role === "SuperAdmin";
    const navigate = useNavigate();
    return(
        <Container className="py-5" style={{maxWidth:720}}>
            <div className="d-flex justify-content-between align-items-start mb-4">
                <div>
                    <h2 className="h3 mb-1">welcome to WorkLog</h2>
                    <span className="text-muted">you are logged in as</span>
                    <Badge bg={isAdmin? "danger" : "secondary"}>{role}</Badge>
                </div>
                <Button as={Link as any} to="/logout" variant="outline-secondary" size="sm">Logout</Button>
            </div>
            <Card className="mb-3">
                <Card.Body>
                    <Card.Title className="h5">Projects</Card.Title>
                    <Card.Text className="text-muted">Track tasks for your project</Card.Text>
                    { <Button /*as={Link as any} to="/projects"*/ onClick={() => navigate("/projects")} variant="primary">Go to projects</Button> }
                </Card.Body>
            </Card>
            {isAdmin && (
                <Card border="danger">
                    <Card.Body>
                        <Card.Title className="h5">Admin panel</Card.Title>
                        <Card.Text className="text-muted">Avalible</Card.Text>
                        <Button as={Link as any} to="/admin" variant="danger">Manage users</Button>
                    </Card.Body>
                </Card>
            )}
        </Container>
    );
}