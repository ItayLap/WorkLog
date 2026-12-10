import {useTimer, formatElapsedSeconds} from "./utils/TimerContext";
import { Button } from "react-bootstrap";
function ColorfulTimer(seconds: number): string{
    const h = Math.floor((seconds/3600) % 24);
    const m = Math.floor((seconds/3600) % 60);
    const s = Math.floor(seconds % 60);
    const pad = (n:number) => n.toString().padStart(2,"0");
    const digits = pad(h) + pad(m) + pad(s);
    const lighter = digits
    .replace(/0/g,"a")
    .replace(/1/g,"b")
    .replace(/2/g,"c")
    .replace(/3/g,"d")
    .replace(/4/g,"e")
    return "#" + lighter;
}


export default function TimerWidget(){
    const {activeEntry, elapsedSeconds, stop} = useTimer();
    if (!activeEntry) {
        return null;
    }
     const backgroundColor = ColorfulTimer(elapsedSeconds);

    return (
        <div className="d-flex align-items-center gap-3 px-3 py-2 text-white sticky-top" style={{background: backgroundColor, zIndex: 1051}}>
            <span className="fs-5 font-monoscope">{formatElapsedSeconds(elapsedSeconds)}</span>
            <span className="small opacity-75">{activeEntry.taskTitle}</span>
            <Button variant="light" size="sm" className="ms-auto" onClick={() => stop()}>Pause</Button>
        </div>

    );
}
