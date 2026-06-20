import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { clearError } from "@/app/store/errorSlice";

export default function ErrorBanner() {
    const dispatch = useAppDispatch();
    const message = useAppSelector(state => state.error.message);

    if (!message) return null;

    return (
        <div className="error-banner">
            <span>{message}</span>
            <button onClick={() => dispatch(clearError())} aria-label="dismiss">x</button>
        </div>
    );
}