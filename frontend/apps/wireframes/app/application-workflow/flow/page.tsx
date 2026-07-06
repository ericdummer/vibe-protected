"use client"

import { useCallback, useRef } from "react"
import Link from "next/link"
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type NodeTypes,
  type Node,
  type Edge,
  useNodesState,
  useEdgesState,
} from "@xyflow/react"
import { toPng } from "html-to-image"
import "@xyflow/react/dist/style.css"
import WireframesShell from "../../_components/WireframesShell"

// ── Custom nodes ──────────────────────────────────────────────────────────────

type StepNodeData = {
  step: number
  label: string
  description: string
  href: string
}

function StepNode({ data }: { data: StepNodeData }) {
  const hs: React.CSSProperties = {
    width: 10,
    height: 10,
    background: "var(--color-primary)",
    border: "2px solid var(--color-surface)",
  }
  return (
    <div className="relative w-52">
      <Handle id="tt" type="target" position={Position.Top}    style={hs} />
      <Handle id="tl" type="target" position={Position.Left}   style={hs} />
      <Handle id="tr" type="target" position={Position.Right}  style={hs} />
      <Handle id="sr" type="source" position={Position.Right}  style={hs} />
      <Handle id="sl" type="source" position={Position.Left}   style={hs} />
      <Handle id="sb" type="source" position={Position.Bottom} style={hs} />

      <div
        className="rounded-lg border overflow-hidden shadow-sm"
        style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
      >
        <div className="flex items-center gap-2 px-3 py-2" style={{ background: "var(--color-primary)" }}>
          <span
            className="h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
            style={{ background: "var(--color-primary-fg)", color: "var(--color-primary)" }}
          >
            {data.step}
          </span>
          <span className="text-xs font-semibold truncate" style={{ color: "var(--color-primary-fg)" }}>
            {data.label}
          </span>
        </div>
        <div className="px-3 py-2 flex items-center justify-between gap-2">
          <p className="text-[11px] leading-snug" style={{ color: "var(--color-text-muted)" }}>
            {data.description}
          </p>
          <Link
            href={data.href}
            className="shrink-0 text-[11px] font-medium hover:underline"
            style={{ color: "var(--color-primary)" }}
            title="View screen"
          >
            →
          </Link>
        </div>
      </div>
    </div>
  )
}

type DecisionNodeData = {
  label: string
  href: string
}

function DecisionNode({ data }: { data: DecisionNodeData }) {
  const w = 180
  const h = 72
  const dhs: React.CSSProperties = {
    width: 10,
    height: 10,
    background: "var(--color-danger, #dc2626)",
    border: "2px solid var(--color-background, #ffffff)",
  }
  return (
    <div style={{ width: w, height: h, position: "relative" }}>
      <Handle id="tt" type="target" position={Position.Top}  style={dhs} />
      <Handle id="tl" type="target" position={Position.Left} style={dhs} />

      <svg width={w} height={h} className="absolute inset-0">
        <polygon
          points={`${w / 2},3 ${w - 3},${h / 2} ${w / 2},${h - 3} 3,${h / 2}`}
          style={{
            fill: "var(--color-danger, #dc2626)",
            fillOpacity: 0.1,
            stroke: "var(--color-danger, #dc2626)",
            strokeWidth: 1.5,
          }}
        />
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center text-center"
        style={{ paddingLeft: 30, paddingRight: 30 }}
      >
        <span
          className="text-[9px] font-bold leading-tight block"
          style={{ color: "var(--color-danger, #dc2626)" }}
        >
          ⚠ {data.label}
        </span>
        <Link
          href={data.href}
          className="text-[9px] hover:underline mt-0.5"
          style={{ color: "var(--color-danger, #dc2626)" }}
          onClick={(e) => e.stopPropagation()}
        >
          view →
        </Link>
      </div>
    </div>
  )
}

const nodeTypes: NodeTypes = {
  step: StepNode as never,
  decision: DecisionNode as never,
}

// ── Flow definition ───────────────────────────────────────────────────────────

const STEP_GAP_Y = 200   // vertical spacing between happy-path steps
const RIGHT_COL = 360    // x position of all decision nodes

const errorEdgeProps: Partial<Edge> = {
  type: "default",
  animated: true,
  style: { stroke: "var(--color-danger, #dc2626)", strokeDasharray: "5 3" },
  labelStyle: { fontSize: 9, fill: "#dc2626", fontWeight: 600 },
  labelBgStyle: { fill: "var(--color-background, #ffffff)", fillOpacity: 0.85 },
  labelBgPadding: [2, 4] as [number, number],
  labelBgBorderRadius: 3,
}

const happyEdgeStyle: React.CSSProperties = {
  stroke: "var(--color-text-muted)",
}

const initialNodes: Node[] = [
  // ── Happy path steps — single vertical column ──
  {
    id: "1",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 0 },
    data: { step: 1, label: "Entry Point", description: "Listing confirmation + email entry", href: "/application-workflow/entry" },
  },
  {
    id: "2",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 1 },
    data: { step: 2, label: "Verify Email", description: "Email confirmation gate + resend", href: "/application-workflow/verify" },
  },
  {
    id: "3",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 2 },
    data: { step: 3, label: "Application Details", description: "Contact, household, residential history", href: "/application-workflow/details" },
  },
  {
    id: "4",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 3 },
    data: { step: 4, label: "Fee Terms", description: "Application fee disclosure + acceptance", href: "/application-workflow/fee-terms" },
  },
  {
    id: "5",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 4 },
    data: { step: 5, label: "Payment", description: "Stripe payment step", href: "/application-workflow/payment" },
  },
  {
    id: "6",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 5 },
    data: { step: 6, label: "Identity Verification", description: "Plaid identity & income hand-off", href: "/application-workflow/verification" },
  },
  {
    id: "7",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 6 },
    data: { step: 7, label: "Review & Submit", description: "Full application summary + submit", href: "/application-workflow/review" },
  },
  {
    id: "8",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 7 },
    data: { step: 8, label: "Confirmation", description: "Application submitted success screen", href: "/application-workflow/confirmation" },
  },
  // ── Decision nodes — right column, same y as source step ──
  {
    id: "d-dup",
    type: "decision",
    position: { x: RIGHT_COL, y: STEP_GAP_Y * 0 },
    data: { label: "Duplicate Application", href: "/application-workflow/entry/duplicate" },
  },
  {
    id: "d-email",
    type: "decision",
    position: { x: RIGHT_COL, y: STEP_GAP_Y * 1 },
    data: { label: "Email Link Expired", href: "/application-workflow/verify/email-expired" },
  },
  {
    id: "d-session",
    type: "decision",
    position: { x: RIGHT_COL, y: STEP_GAP_Y * 2 },
    data: { label: "Session Timeout", href: "/application-workflow/details/session-timeout" },
  },
  {
    id: "d-payment",
    type: "decision",
    position: { x: RIGHT_COL, y: STEP_GAP_Y * 4 },
    data: { label: "Payment Declined", href: "/application-workflow/payment/payment-failed" },
  },
  {
    id: "d-plaid",
    type: "decision",
    position: { x: RIGHT_COL, y: STEP_GAP_Y * 5 },
    data: { label: "Plaid Connection Failed", href: "/application-workflow/verification/plaid-failed" },
  },
  {
    id: "d-identity",
    type: "decision",
    position: { x: RIGHT_COL, y: STEP_GAP_Y * 5 + 90 },
    data: { label: "Identity Mismatch", href: "/application-workflow/verification/identity-mismatch" },
  },
  {
    id: "d-submit",
    type: "decision",
    position: { x: RIGHT_COL, y: STEP_GAP_Y * 6 },
    data: { label: "Submission Failed", href: "/application-workflow/review/submit-failed" },
  },
]

const initialEdges: Edge[] = [
  // ── Happy path — vertical top-to-bottom ──
  { id: "e1-2", source: "1", sourceHandle: "sb", target: "2", targetHandle: "tt", type: "default", style: happyEdgeStyle },
  { id: "e2-3", source: "2", sourceHandle: "sb", target: "3", targetHandle: "tt", type: "default", style: happyEdgeStyle },
  { id: "e3-4", source: "3", sourceHandle: "sb", target: "4", targetHandle: "tt", type: "default", style: happyEdgeStyle },
  { id: "e4-5", source: "4", sourceHandle: "sb", target: "5", targetHandle: "tt", type: "default", style: happyEdgeStyle },
  { id: "e5-6", source: "5", sourceHandle: "sb", target: "6", targetHandle: "tt", type: "default", style: happyEdgeStyle },
  { id: "e6-7", source: "6", sourceHandle: "sb", target: "7", targetHandle: "tt", type: "default", style: happyEdgeStyle },
  { id: "e7-8", source: "7", sourceHandle: "sb", target: "8", targetHandle: "tt", type: "default", style: happyEdgeStyle },
  // ── Error paths — horizontal right branch ──
  { id: "e1-d-dup",      source: "1", sourceHandle: "sr", target: "d-dup",      targetHandle: "tl", ...errorEdgeProps, label: "duplicate" },
  { id: "e2-d-email",    source: "2", sourceHandle: "sr", target: "d-email",    targetHandle: "tl", ...errorEdgeProps, label: "link expired" },
  { id: "e3-d-session",  source: "3", sourceHandle: "sr", target: "d-session",  targetHandle: "tl", ...errorEdgeProps, label: "session timeout" },
  { id: "e5-d-payment",  source: "5", sourceHandle: "sr", target: "d-payment",  targetHandle: "tl", ...errorEdgeProps, label: "card declined" },
  { id: "e6-d-plaid",    source: "6", sourceHandle: "sr", target: "d-plaid",    targetHandle: "tl", ...errorEdgeProps, label: "plaid failed" },
  { id: "e6-d-identity", source: "6", sourceHandle: "sr", target: "d-identity", targetHandle: "tl", ...errorEdgeProps, label: "id mismatch" },
  { id: "e7-d-submit",   source: "7", sourceHandle: "sr", target: "d-submit",   targetHandle: "tl", ...errorEdgeProps, label: "submit error" },
]

// ── Diagram ───────────────────────────────────────────────────────────────────

function FlowDiagram() {
  const [nodes, , onNodesChange] = useNodesState(initialNodes)
  const [edges, , onEdgesChange] = useEdgesState(initialEdges)
  const flowRef = useRef<HTMLDivElement>(null)

  const downloadPng = useCallback(async () => {
    if (!flowRef.current) return
    const dataUrl = await toPng(flowRef.current, {
      backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--color-background").trim() || "#ffffff",
      pixelRatio: 2,
    })
    const a = document.createElement("a")
    a.href = dataUrl
    a.download = "rental-application-flow.png"
    a.click()
  }, [])

  return (
    <div className="flex flex-col h-full">
      {/* Page header */}
      <div
        className="flex items-center justify-between px-6 py-4 border-b shrink-0"
        style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
      >
        <div>
          <h1 className="text-base font-semibold" style={{ color: "var(--color-text-base)" }}>
            Rental Application Flow
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            Solid edges = happy path · Animated dashed = error branches
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={downloadPng}
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-70"
            style={{ color: "var(--color-text-muted)" }}
          >
            ↓ Download PNG
          </button>
          <Link
            href="/application-workflow"
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-80"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            View Screens →
          </Link>
        </div>
      </div>

      {/* React Flow canvas */}
      <div ref={flowRef} className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          nodesConnectable={false}
          style={{ background: "var(--color-background)" }}
        >
          <Background color="var(--color-border)" gap={20} />
          <Controls />
          <MiniMap
            nodeColor={(node) => node.type === "decision" ? "#dc2626" : "var(--color-primary)"}
            maskColor="rgba(0,0,0,0.05)"
            style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
          />
        </ReactFlow>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function RentalApplicationFlowPage() {
  return (
    <WireframesShell>
      <ReactFlowProvider>
        <FlowDiagram />
      </ReactFlowProvider>
    </WireframesShell>
  )
}
