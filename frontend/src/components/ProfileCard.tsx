import { CardBody, CardContainer, CardItem } from "@/components/ui/3d-card";
import { Avatar } from "./Avatar";
import type { User } from "@/lib/api";

export function ProfileCard({
  user,
  connections,
  onSignOut,
}: {
  user: User;
  connections: number;
  onSignOut: () => void;
}) {
  return (
    <CardContainer containerClassName="py-6" className="w-full">
      <CardBody className="h-auto w-full max-w-xl rounded-3xl border border-white/10 bg-surface p-8 sm:p-10">
        <CardItem translateZ={70}>
          <Avatar name={user.name} id={user.id} src={user.avatarUrl} className="size-24 rounded-2xl text-3xl" />
        </CardItem>
        <CardItem as="h2" translateZ={50} className="mt-8 block text-5xl font-black leading-[0.9] tracking-tighter sm:text-6xl">
          {user.name}
        </CardItem>
        <CardItem as="p" translateZ={40} className="mt-3 block font-mono text-xs uppercase tracking-widest text-accent">
          {user.headline ?? "member"}
        </CardItem>
        <CardItem as="p" translateZ={30} className="mt-6 block max-w-md text-base leading-relaxed text-mute">
          {user.bio ?? ""}
        </CardItem>
        <div className="mt-10 flex w-full items-center justify-between">
          <CardItem translateZ={40} className="font-mono text-xs text-mute">
            {connections} connections · {user.email}
          </CardItem>
          <CardItem
            translateZ={50}
            as="button"
            onClick={onSignOut}
            className="font-mono text-xs text-mute transition-colors hover:text-accent"
          >
            [sign out]
          </CardItem>
        </div>
      </CardBody>
    </CardContainer>
  );
}
