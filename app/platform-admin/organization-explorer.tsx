"use client";
import { useMemo, useState } from "react";

type Organization = {
  organization_id: string; organization_name: string; organization_slug: string;
  organization_status: string; created_at: string | Date; facility_count: string | number;
};
type Facility = {
  facility_id: string; organization_id: string; facility_name: string; facility_code: string;
  facility_type: string; facility_status: string; timezone: string; created_at: string | Date;
};
type Props = { organizations: Organization[]; facilities: Facility[] };

const dateLabel = (value: string | Date) => new Intl.DateTimeFormat("en-NG", {
  day: "2-digit", month: "short", year: "numeric",
}).format(new Date(value));
const initials = (value: string) => value.split(/\s+/).filter(Boolean).slice(0, 2)
  .map((part) => part[0]).join("").toUpperCase();
const facilityTypeLabel = (value: string) => {
  const labels: Record<string, string> = {
    clinic: "Clinic", hospital: "Hospital", diagnostic_centre: "Diagnostic centre", other: "Other facility",
  };
  return labels[value] ?? value.replaceAll("_", " ");
};
const statusLabel = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function OrganizationExplorer({ organizations, facilities }: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState("recent");
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const [copied, setCopied] = useState("");

  const filteredOrganizations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = organizations.filter((organization) => {
      const matchesQuery = !normalizedQuery ||
        organization.organization_name.toLowerCase().includes(normalizedQuery) ||
        organization.organization_slug.toLowerCase().includes(normalizedQuery);
      return matchesQuery && (status === "all" || organization.organization_status === status);
    });
    return filtered.sort((a, b) => {
      if (sort === "name") return a.organization_name.localeCompare(b.organization_name);
      if (sort === "facilities") return Number(b.facility_count) - Number(a.facility_count);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [organizations, query, sort, status]);

  const selectedOrganization = organizations.find((item) => item.organization_id === selectedOrganizationId);
  const organizationFacilities = selectedOrganization
    ? facilities.filter((item) => item.organization_id === selectedOrganization.organization_id) : [];
  const selectedFacility = organizationFacilities.find((item) => item.facility_id === selectedFacilityId);

  async function copyValue(label: string, value: string) {
    try { await navigator.clipboard.writeText(value); setCopied(label); }
    catch { setCopied("Clipboard unavailable"); }
  }

  if (selectedOrganization) {
    return (
      <section className="org-explorer" aria-label="Organization explorer">
        <div className="org-detail-toolbar">
          <button className="org-back-button" type="button" onClick={() => {
            setSelectedOrganizationId(null); setSelectedFacilityId(null); setCopied("");
          }}><span>←</span> Network overview</button>
          <span className="org-view-context">ORGANIZATION PROFILE</span>
        </div>
        <div className="org-detail-hero">
          <div className="org-monogram org-monogram-large">{initials(selectedOrganization.organization_name)}</div>
          <div className="org-detail-identity">
            <div className="org-detail-title-row">
              <h2>{selectedOrganization.organization_name}</h2>
              <span className={"org-status org-status-" + selectedOrganization.organization_status}>
                <i /> {statusLabel(selectedOrganization.organization_status)}
              </span>
            </div>
            <p>{selectedOrganization.organization_slug}</p><small>Caregrid network organization</small>
          </div>
          <button className="org-copy-button" type="button"
            onClick={() => copyValue("Organization ID copied", selectedOrganization.organization_id)}>
            {copied === "Organization ID copied" ? "✓ Copied" : "Copy organization ID"}
          </button>
        </div>
        <div className="org-detail-metrics">
          <article><span>FACILITIES</span><strong>{organizationFacilities.length}</strong><small>Registered locations</small></article>
          <article><span>ORGANIZATION STATUS</span><strong className="org-metric-status">{statusLabel(selectedOrganization.organization_status)}</strong><small>Platform availability</small></article>
          <article><span>ON THE NETWORK SINCE</span><strong className="org-metric-date">{dateLabel(selectedOrganization.created_at)}</strong><small>Organization created</small></article>
        </div>
        <div className="org-section-heading">
          <div><span>LOCATION DIRECTORY</span><h3>Facilities</h3><p>Choose a facility to inspect its operational profile.</p></div>
          <small>{organizationFacilities.length} {organizationFacilities.length === 1 ? "facility" : "facilities"}</small>
        </div>
        {organizationFacilities.length === 0 ? (
          <div className="org-empty-facilities"><span>⌂</span><b>No facilities registered</b>
            <p>This organization does not have any facilities in the directory yet.</p></div>
        ) : (
          <div className="org-facility-grid">
            {organizationFacilities.map((facility) => (
              <button className={selectedFacilityId === facility.facility_id ? "facility-card selected" : "facility-card"}
                type="button" key={facility.facility_id}
                onClick={() => setSelectedFacilityId(selectedFacilityId === facility.facility_id ? null : facility.facility_id)}
                aria-pressed={selectedFacilityId === facility.facility_id}>
                <span className="facility-card-icon">⌂</span>
                <span className="facility-card-main"><b>{facility.facility_name}</b>
                  <small>{facility.facility_code} <i /> {facilityTypeLabel(facility.facility_type)}</small></span>
                <span className={"facility-status facility-status-" + facility.facility_status}>{statusLabel(facility.facility_status)}</span>
                <span className="facility-card-arrow">↗</span>
              </button>
            ))}
          </div>
        )}
        {selectedFacility && (
          <section className="facility-inspector" aria-live="polite">
            <div className="facility-inspector-heading">
              <div><span>FACILITY PROFILE</span><h3>{selectedFacility.facility_name}</h3></div>
              <button type="button" onClick={() => setSelectedFacilityId(null)} aria-label="Close facility details">×</button>
            </div>
            <div className="facility-inspector-grid">
              <div><small>FACILITY CODE</small><b>{selectedFacility.facility_code}</b></div>
              <div><small>FACILITY TYPE</small><b>{facilityTypeLabel(selectedFacility.facility_type)}</b></div>
              <div><small>STATUS</small><b>{statusLabel(selectedFacility.facility_status)}</b></div>
              <div><small>TIME ZONE</small><b>{selectedFacility.timezone}</b></div>
              <div><small>REGISTERED</small><b>{dateLabel(selectedFacility.created_at)}</b></div>
              <div><small>FACILITY ID</small><button type="button"
                onClick={() => copyValue("Facility ID copied", selectedFacility.facility_id)}>
                {copied === "Facility ID copied" ? "✓ Copied" : "Copy ID"}</button></div>
            </div>
          </section>
        )}
        <div className="org-privacy-note"><span>⌑</span>
          <p><b>Platform boundary active.</b> This directory shows organization and facility administration metadata only. Patient and clinical records remain inside their authorized tenant workspace.</p>
        </div>
      </section>
    );
  }

  const counts = {
    all: organizations.length,
    active: organizations.filter((item) => item.organization_status === "active").length,
    suspended: organizations.filter((item) => item.organization_status === "suspended").length,
    closed: organizations.filter((item) => item.organization_status === "closed").length,
  };

  return (
    <section className="org-explorer" id="organizations" aria-label="Organization explorer">
      <div className="org-explorer-heading">
        <div><span>CAREGRID NETWORK</span><h2>Organization directory</h2>
          <p>Explore every tenant connected to the platform.</p></div>
        <div className="org-view-switch" role="group" aria-label="Directory layout">
          <button type="button" className={view === "grid" ? "active" : ""} onClick={() => setView("grid")} aria-label="Grid view">▦</button>
          <button type="button" className={view === "list" ? "active" : ""} onClick={() => setView("list")} aria-label="List view">☷</button>
        </div>
      </div>
      <div className="org-directory-toolbar">
        <label className="org-search"><span>⌕</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder="Search organizations or slugs..." aria-label="Search organizations" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search">×</button>}
        </label>
        <label className="org-sort"><span>Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort organizations">
            <option value="recent">Recently added</option><option value="name">Name</option>
            <option value="facilities">Most facilities</option>
          </select>
        </label>
      </div>
      <div className="org-filter-row" role="group" aria-label="Filter organizations by status">
        {(["all", "active", "suspended", "closed"] as const).map((item) => (
          <button key={item} type="button" className={status === item ? "active" : ""} onClick={() => setStatus(item)}>
            {statusLabel(item === "all" ? "all organizations" : item)}<span>{counts[item]}</span>
          </button>
        ))}
      </div>
      <div className="org-results-line">
        <span><b>{filteredOrganizations.length}</b> {filteredOrganizations.length === 1 ? "organization" : "organizations"} shown</span>
        <span>SELECT A CARD TO OPEN ITS PROFILE <i>↗</i></span>
      </div>
      {filteredOrganizations.length === 0 ? (
        <div className="org-empty-state"><span>⌕</span><b>No organizations match this view</b>
          <p>Try another search or status filter, or provision a new organization.</p>
          <button type="button" onClick={() => { setQuery(""); setStatus("all"); }}>Reset filters</button></div>
      ) : (
        <div className={view === "grid" ? "org-card-grid" : "org-card-list"}>
          {filteredOrganizations.map((organization, index) => (
            <button className="org-card" type="button" key={organization.organization_id}
              onClick={() => { setSelectedOrganizationId(organization.organization_id); setSelectedFacilityId(null); setCopied(""); }}
              style={{ animationDelay: (Math.min(index, 8) * 45) + "ms" }}>
              <span className="org-card-top"><span className="org-monogram">{initials(organization.organization_name)}</span>
                <span className={"org-status org-status-" + organization.organization_status}><i /> {statusLabel(organization.organization_status)}</span></span>
              <span className="org-card-name">{organization.organization_name}</span>
              <span className="org-card-slug">{organization.organization_slug}</span>
              <span className="org-card-bottom"><span><b>{organization.facility_count}</b> {Number(organization.facility_count) === 1 ? "facility" : "facilities"}</span>
                <span>Added {dateLabel(organization.created_at)}</span></span>
              <span className="org-card-open">Open profile <i>↗</i></span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
