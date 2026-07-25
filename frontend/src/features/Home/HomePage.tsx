import "./HomePage.css";
import WelcomePanel from "./components/WelcomePanel/WelcomePanel";
import AllRoomsList from "./components/AllRoomsList/AllRoomsList";
import AvatarMenu from "@/shared/components/AvatarMenu/AvatarMenu";
import UserStatsCard from "@/features/UserProfile/components/UserStatsCard/UserStatsCard";
import LeaderboardCard from "@/features/Leaderboard/components/LeaderboardCard/LeaderboardCard";

export default function HomePage() {
  return (
    <div className="home-page">
      <header className="home-page__header">
        <AvatarMenu />
      </header>

      <div className="home-page__body">
        <div className="home-page__main">
          <WelcomePanel />
          <AllRoomsList />
        </div>

        <aside className="home-page__aside">
          <UserStatsCard />
          <LeaderboardCard />
        </aside>
      </div>
    </div>
  );
}
