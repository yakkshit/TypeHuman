import type { Metadata } from "next";
import { CommunityClient } from "@/components/CommunityClient";
import { fetchGitHubDiscussions, fetchGitHubIssues } from "@/lib/communityData";

export const metadata: Metadata = {
  title: "Community, Discussions & Issues",
  description:
    "Live GitHub Discussions, open & resolved Issues, engineering write-ups, and the TypeHuman (.th) feature roadmap."
};

export default async function CommunityPage() {
  const [initialIssues, initialDiscussions] = await Promise.all([
    fetchGitHubIssues(),
    fetchGitHubDiscussions()
  ]);

  return (
    <CommunityClient
      initialIssues={initialIssues}
      initialDiscussions={initialDiscussions}
    />
  );
}
