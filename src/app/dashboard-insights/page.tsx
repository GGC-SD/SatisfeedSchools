"use client";
import Header from "@/app/dashboard-insights/components/ui/header";
import DashboardContentDisplay from "./components/dashboard-content-display";
import React, { useEffect, useState } from "react";
import Footer from "./components/ui/footer";
import { SidebarLayout } from "@/components/ui/sidebar";

export default function DashboardSchools() {
  return (
    <SidebarLayout>
        <div className="flex min-w-0 w-full flex-col">
            <Header />
            <DashboardContentDisplay />
            <Footer />
        </div>
    </SidebarLayout>
);
}
