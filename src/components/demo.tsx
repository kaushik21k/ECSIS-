"use client";

import { MarketingDashboard } from "@/components/ui/dashboard-1"; // Adjust the import path

const MarketingDashboardDemo = () => {
    // Sample data to pass into the component
    const sampleTeamActivities = {
        totalHours: 16.5,
        stats: [
            { label: "Productive", value: 45, color: "bg-green-400" },
            { label: "Middle", value: 25, color: "bg-lime-300" },
            { label: "Break", value: 15, color: "bg-yellow-300" },
            { label: "Idle", value: 15, color: "bg-slate-800 dark:bg-slate-700" },
        ],
    };

    const sampleTeam = {
        memberCount: 235,
        members: [
            { id: "1", name: "Olivia Martin", avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&q=80" },
            { id: "2", name: "Jackson Lee", avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&q=80" },
            { id: "3", name: "Isabella Nguyen", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&q=80" },
            { id: "4", name: "William Kim", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&q=80" },
        ],
    };

    const sampleCta = {
        text: "Manage your activities and team members",
        buttonText: "See All",
        onButtonClick: () => alert("'See All' button clicked!"),
    };

    return (
        <div className="flex items-center justify-center min-h-screen p-4 bg-background">
            <MarketingDashboard
                teamActivities={sampleTeamActivities}
                team={sampleTeam}
                cta={sampleCta}
                onFilterClick={() => alert("Filter clicked!")}
            />
        </div>
    );
};

export default MarketingDashboardDemo;
