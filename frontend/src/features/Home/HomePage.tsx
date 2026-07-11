import "./HomePage.css";
import WelcomePanel from "./components/WelcomePanel/WelcomePanel";
import AllRoomsList from "./components/AllRoomsList/AllRoomsList";

export default function HomePage() {
  return (
    <div className="home-page">
      <WelcomePanel />
      <AllRoomsList />
    </div>
  );
}
