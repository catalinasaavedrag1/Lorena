import { Suspense } from "react";
import { AccountGate, AccountHeader, AccountNav, AccountNavActive } from "@/features/account/account-shell";

export const metadata = { title: "Mi cuenta" };

export default function AccountLayout({ children }: LayoutProps<"/mi-cuenta">) {
  return (
    <div className="container-page pb-16 lg:pb-24">
      <AccountGate>
        <AccountHeader />
        <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
          <aside className="lg:sticky lg:top-40 lg:self-start">
            <Suspense fallback={<AccountNav />}>
              <AccountNavActive />
            </Suspense>
          </aside>
          <div className="min-w-0 pt-6 lg:pt-0">{children}</div>
        </div>
      </AccountGate>
    </div>
  );
}
