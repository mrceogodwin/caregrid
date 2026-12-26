import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import { getPlatformAdminRole, getPlatformAdminStatus } from "@/lib/platform/access";
import { ActivatePlatformAdminForm } from "./activate-platform-admin-form";
import { CreateOrganizationForm } from "./create-organization-form";
import { OrganizationExplorer } from "./organization-explorer";

export const dynamic = "force-dynamic";

type SessionUser = {
  id: string; email?: string | null; name?: string | null; emailVerified?: boolean;
};
type PlatformOrganization = {
  organization_id: string; organization_name: string; organization_slug: string;
  organization_status: string; created_at: string | Date; facility_count: string | number;
};
type PlatformFacility = {
  facility_id: string; organization_id: string; facility_name: string; facility_code: string;
  facility_type: string; facility_status: string; timezone: string; created_at: string | Date;
};

export default async function PlatformAdminPage() {
  const result = await auth.getSession() as {
    data?: { user?: SessionUser | null } | null; user?: SessionUser | null;
  };
  const user = result.data?.user ?? result.user ?? null;
  if (!user) redirect("/auth/sign-in");

  const role = await getPlatformAdminRole(user);
  if (role !== "platform_super_admin" || !user.email) {
    const status = await getPlatformAdminStatus(user);
    if (status === "pending_activation") {
      return (
        <main className="access-state">
          <div className="access-mark">✚</div><p className="auth-eyebrow">CAREGRID · PLATFORM CONTROL</p>
          <h1>Your identity is verified.</h1>
          <p>This verified account matches the pending Platform Super Admin invitation.</p>
          <p>Activate platform access to manage organizations and facilities. This action is recorded in the platform audit log.</p>
          <ActivatePlatformAdminForm />
        </main>
      );
    }
    return (
      <main className="access-state">
        <div className="access-mark">✚</div><p className="auth-eyebrow">PLATFORM CONTROL</p>
        <h1>Access not authorized.</h1>
        <p>This account does not have verified Platform Super Admin access.</p>
        <p>Platform access requires a verified identity and an enabled platform authorization.</p>
        <a className="auth-submit" href="/auth/sign-in">Return to sign in <span>→</span></a>
      </main>
    );
  }

  const db = getDb();
  const email = user.email.trim().toLowerCase();
  const [organizations, facilities] = await Promise.all([
    db<PlatformOrganization[]>`
      SELECT * FROM app_private.platform_list_organizations(${user.id}, ${email})
    `,
    db<PlatformFacility[]>`
      SELECT * FROM app_private.platform_list_facilities(${user.id}, ${email})
    `,
  ]);

  const facilityCount = facilities.length;
  const activeCount = organizations.filter((item) => item.organization_status === "active").length;
  const suspendedCount = organizations.filter((item) => item.organization_status === "suspended").length;
  const displayName = user.name?.trim().split(/\s+/)[0] || "there";

  return (
    <div className="platform-layout">
      <aside className="platform-sidebar">
        <a className="platform-brand" href="/platform-admin">
          <span className="platform-brand-mark">✚</span><span>caregrid<small>PLATFORM CONTROL</small></span>
        </a>
        <div className="platform-nav-label">CONTROL CENTRE</div>
        <a className="platform-nav-item active" href="/platform-admin"><span>▦</span> Overview</a>
        <a className="platform-nav-item" href="#organizations"><span>◫</span> Organizations</a>
        <a className="platform-nav-item" href="#provision"><span>＋</span> Provisioning</a>
        <div className="platform-sidebar-insight">
          <span className="platform-insight-mark">✳</span><b>One connected network.</b>
          <p>Every organization. Every facility. One considered operating layer.</p>
        </div>
        <div className="platform-sidebar-spacer" />
        <div className="platform-user">
          <span className="platform-user-avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</span>
          <span><b>{user.name || "Platform admin"}</b><small>{user.email}</small></span>
        </div>
      </aside>
      <main className="platform-main">
        <header className="platform-topbar">
          <div><span>Caregrid</span><i>/</i><b>Platform overview</b></div>
          <span className="platform-secure-label"><i /> Secure platform session <b>·</b> Super Admin</span>
        </header>
        <section className="platform-content">
          <div className="platform-page-heading">
            <div><p className="platform-eyebrow">THE CAREGRID CONTROL CENTRE</p>
              <h1>Good to see you, {displayName}.</h1>
              <p>Your view across the organizations shaping the Caregrid network.</p></div>
            <a className="platform-primary-button platform-heading-button" href="#provision">＋ Provision organization <span>→</span></a>
          </div>
          <div className="platform-notice">
            <span>⌑</span><div><b>Platform access is active</b>
              <p>You are managing the Caregrid network. Tenant clinical and patient records remain outside this workspace.</p></div>
            <small>VERIFIED SUPER ADMIN</small>
          </div>
          <div className="platform-stats">
            <article><span>Organizations</span><strong>{organizations.length.toLocaleString("en-NG")}</strong><small>Connected tenant accounts</small><i className="platform-stat-accent" /></article>
            <article><span>Active organizations</span><strong>{activeCount.toLocaleString("en-NG")}</strong><small>Available on the network</small><i className="platform-stat-accent" /></article>
            <article><span>Facilities</span><strong>{facilityCount.toLocaleString("en-NG")}</strong><small>Across all organizations</small><i className="platform-stat-accent" /></article>
            <article><span>Suspended organizations</span><strong>{suspendedCount.toLocaleString("en-NG")}</strong><small>Require platform review</small><i className="platform-stat-accent" /></article>
          </div>
          <div className="platform-work-grid platform-work-grid-enhanced">
            <OrganizationExplorer organizations={organizations} facilities={facilities} />
            <section className="platform-panel platform-provision-panel" id="provision">
              <div className="platform-provision-intro">
                <span>01 / NETWORK GROWTH</span><h2>Bring a new organization into Caregrid.</h2>
                <p>Create the tenant and its first facility in one controlled provisioning flow.</p>
              </div>
              <CreateOrganizationForm />
            </section>
          </div>
          <p className="platform-footer-note">CAREGRID PLATFORM CONTROL <span>·</span> Access is verified server-side. Organization provisioning is recorded in the platform audit trail.</p>
        </section>
      </main>
    </div>
  );
}
