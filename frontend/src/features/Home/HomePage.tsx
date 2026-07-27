import "./HomePage.css";
import WelcomePanel from "./components/WelcomePanel/WelcomePanel";
import AllRoomsList from "./components/AllRoomsList/AllRoomsList";
import ProfileMenu from "@/features/Auth/components/ProfileMenu/ProfileMenu";
import AvatarMenu from "@/shared/components/AvatarMenu/AvatarMenu";
import UserStatsCard from "@/features/UserProfile/components/UserStatsCard/UserStatsCard";
import LeaderboardCard from "@/features/Leaderboard/components/LeaderboardCard/LeaderboardCard";

export default function HomePage() {
  return (
    <div className="home-page">
      <div className="home-page__profile">
        <ProfileMenu />
      </div>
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
