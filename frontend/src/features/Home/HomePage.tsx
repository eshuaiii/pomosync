import "./HomePage.css";
import WelcomePanel from "./components/WelcomePanel/WelcomePanel";
import AllRoomsList from "./components/AllRoomsList/AllRoomsList";
import ProfileMenu from "@/features/Auth/components/ProfileMenu/ProfileMenu";

export default function HomePage() {
  return (
    <div className="home-page">
      <div className="home-page__profile">
        <ProfileMenu />
      </div>
      <WelcomePanel />
      <AllRoomsList />
    </div>
  );
}
