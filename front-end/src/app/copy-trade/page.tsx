import CopyTrading from "@/components/copyTrade";

export const metadata = {
  title: "Copy Trading | LB Pump",
  description: "Top traders, live signals and mirrored copy trades.",
};

export default function Page() {
  return (
    <div className="w-full min-h-[calc(100vh-100px)]">
      <div className="max-w-[1240px] mx-auto w-full px-4 py-6">
        <CopyTrading />
      </div>
    </div>
  );
}
