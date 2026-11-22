import { getDeps } from '@/server/api/common';
import { InterviewFlow } from '@/ui/components/interview-flow';

export default function HomePage() {
  const { data } = getDeps();
  const tracks = data.tracks.map((t) => ({
    id: t.id,
    title: t.title,
    level: t.level,
    topicCount: t.topics.length,
  }));
  const topicTitles = Object.fromEntries(
    data.tracks.flatMap((t) =>
      t.topics.map((topic) => [topic.id, topic.title]),
    ),
  );
  const criteria = data.rubric.criteria.map(({ id, title }) => ({ id, title }));
  return (
    <InterviewFlow
      tracks={tracks}
      topicTitles={topicTitles}
      criteria={criteria}
    />
  );
}
