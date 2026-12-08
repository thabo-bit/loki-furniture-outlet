import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Eye,
  MessageCircle,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { formatZar } from '../lib/utils';
import type { AnalyticsEvent, Enquiry, Order, Product } from '../types';

interface AdminAnalyticsPanelProps {
  orders: Order[];
  products: Product[];
  analyticsEvents: AnalyticsEvent[];
  subscribersCount: number;
  enquiries: Enquiry[];
}

type WindowRange = '7d' | '30d' | '6m' | 'all';

export const AdminAnalyticsPanel: React.FC<AdminAnalyticsPanelProps> = ({
  orders,
  products,
  analyticsEvents,
  subscribersCount,
  enquiries,
}) => {
  const [range, setRange] = useState<WindowRange>('30d');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const cutoffMs = useMemo(() => {
    const now = Date.now();
    if (range === '7d') return now - 7 * 86400000;
    if (range === '30d') return now - 30 * 86400000;
    if (range === '6m') return now - 180 * 86400000;
    return 0;
  }, [range]);

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) => {
        if (o.orderStatus === 'Cancelled') return false;
        if (!cutoffMs) return true;
        return new Date(o.createdAt).getTime() >= cutoffMs;
      }),
    [orders, cutoffMs]
  );

  const filteredEvents = useMemo(
    () =>
      analyticsEvents.filter((e) => {
        if (!cutoffMs) return true;
        return new Date(e.createdAt).getTime() >= cutoffMs;
      }),
    [analyticsEvents, cutoffMs]
  );

  // Sales metrics
  const totalRevenue = useMemo(
    () => filteredOrders.reduce((s, o) => s + o.totalAmount, 0),
    [filteredOrders]
  );
  const paidRevenue = useMemo(
    () =>
      filteredOrders
        .filter((o) => o.paymentStatus === 'Paid')
        .reduce((s, o) => s + o.totalAmount, 0),
    [filteredOrders]
  );
  const aov = filteredOrders.length > 0 ? Math.round(totalRevenue / filteredOrders.length) : 0;

  // Repeat customer rate
  const repeatRate = useMemo(() => {
    const counts = new Map<string, number>();
    orders.forEach((o) => {
      const k = o.email.toLowerCase();
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    if (counts.size === 0) return 0;
    const repeats = Array.from(counts.values()).filter((c) => c > 1).length;
    return Math.round((repeats / counts.size) * 100);
  }, [orders]);

  // Monthly / bucketed revenue series (last 6 months)
  const monthlySeries = useMemo(() => {
    const buckets: Array<{ key: string; label: string; revenue: number; count: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-ZA', { month: 'short' });
      buckets.push({ key, label, revenue: 0, count: 0 });
    }
    orders.forEach((o) => {
      if (o.orderStatus === 'Cancelled') return;
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const b = buckets.find((x) => x.key === key);
      if (b) {
        b.revenue += o.totalAmount;
        b.count += 1;
      }
    });
    return buckets;
  }, [orders]);

  const maxMonthlyRev = Math.max(1000, ...monthlySeries.map((b) => b.revenue));

  // Category revenue breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { revenue: number; units: number }>();
    ['Headboards', 'Beds', 'Lounge Furniture', 'Dining Furniture', 'Accessories'].forEach((c) =>
      map.set(c, { revenue: 0, units: 0 })
    );
    filteredOrders.forEach((o) => {
      o.items.forEach((item) => {
        const prev = map.get(item.category) || { revenue: 0, units: 0 };
        map.set(item.category, {
          revenue: prev.revenue + item.lineTotal,
          units: prev.units + item.quantity,
        });
      });
    });
    return Array.from(map.entries()).map(([category, stats]) => ({
      category,
      ...stats,
      share: totalRevenue > 0 ? Math.round((stats.revenue / totalRevenue) * 100) : 0,
    }));
  }, [filteredOrders, totalRevenue]);

  // Payment method distribution
  const paymentMix = useMemo(() => {
    const labels: Record<string, string> = {
      manual_eft: 'Manual EFT Transfer',
      card: 'Legacy Card',
      instant_eft: 'Legacy Instant EFT',
      pay_on_collection: 'Legacy Pay on Collection',
    };
    const counts: Record<string, { count: number; total: number }> = {
      manual_eft: { count: 0, total: 0 },
    };
    filteredOrders.forEach((o) => {
      if (!counts[o.paymentMethod]) counts[o.paymentMethod] = { count: 0, total: 0 };
      counts[o.paymentMethod].count += 1;
      counts[o.paymentMethod].total += o.totalAmount;
    });
    return Object.entries(counts).map(([method, data]) => ({
      method,
      label: labels[method] || method,
      ...data,
      pct: filteredOrders.length > 0 ? Math.round((data.count / filteredOrders.length) * 100) : 0,
    }));
  }, [filteredOrders]);

  // Customer Engagement Funnel
  const funnel = useMemo(() => {
    const views = filteredEvents.filter((e) => e.eventType === 'product_view').length;
    const quickViews = filteredEvents.filter((e) => e.eventType === 'quick_view').length;
    const addToCart = filteredEvents.filter((e) => e.eventType === 'add_to_cart').length;
    const checkoutStart = filteredEvents.filter((e) => e.eventType === 'checkout_start').length;
    const purchases = filteredEvents.filter((e) => e.eventType === 'purchase').length;
    const whatsappClicks = filteredEvents.filter((e) => e.eventType === 'whatsapp_click').length;

    const topViewedMap = new Map<string, { name: string; views: number; adds: number }>();
    filteredEvents.forEach((e) => {
      if (!e.productName) return;
      if (e.eventType !== 'product_view' && e.eventType !== 'add_to_cart') return;
      const prev = topViewedMap.get(e.productName) || { name: e.productName, views: 0, adds: 0 };
      if (e.eventType === 'product_view') prev.views += 1;
      if (e.eventType === 'add_to_cart') prev.adds += 1;
      topViewedMap.set(e.productName, prev);
    });

    const topViewed = Array.from(topViewedMap.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);

    const maxStep = Math.max(1, views + quickViews, addToCart, checkoutStart, purchases);
    const conversionRate =
      views + quickViews > 0
        ? (((purchases || filteredOrders.length) / (views + quickViews)) * 100).toFixed(1)
        : '0.0';

    return {
      views,
      quickViews,
      addToCart,
      checkoutStart,
      purchases: Math.max(purchases, filteredOrders.length),
      whatsappClicks,
      conversionRate,
      maxStep,
      topViewed,
    };
  }, [filteredEvents, filteredOrders.length]);

  // Top performing SKUs by revenue
  const topSkus = useMemo(() => {
    const map = new Map<string, { name: string; units: number; revenue: number; stock: number }>();
    products.forEach((p) =>
      map.set(p.id, { name: p.name, units: 0, revenue: 0, stock: p.stock })
    );
    filteredOrders.forEach((o) => {
      o.items.forEach((item) => {
        const prev = map.get(item.productId) || {
          name: item.name,
          units: 0,
          revenue: 0,
          stock: 0,
        };
        prev.units += item.quantity;
        prev.revenue += item.lineTotal;
        map.set(item.productId, prev);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
  }, [filteredOrders, products]);

  return (
    <div className="space-y-6">
      {/* Header + Timeframe Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1E1E1C]">
            Sales Performance & Customer Engagement
          </h2>
          <p className="text-xs text-[#1E1E1C]/65 mt-0.5">
            Live revenue velocity, Manual EFT verification mix, and shopper funnel telemetry
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE6] border border-[#1E1E1C]/10 rounded-lg self-start">
          {(
            [
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: '6m', label: '6 Months' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                range === opt.id
                  ? 'bg-white text-[#1E1E1C] shadow-xs'
                  : 'text-[#1E1E1C]/70 hover:text-[#1E1E1C]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#1E1E1C]/10 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#1E1E1C]/60 mb-2">
            <span>Period Gross Sales</span>
            <TrendingUp className="w-4 h-4 text-[#6E7F29]" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1E1E1C]">
            {formatZar(totalRevenue)}
          </p>
          <p className="text-xs text-[#6E7F29] mt-1 tabular-nums">
            {formatZar(paidRevenue)} settled · {filteredOrders.length} orders
          </p>
        </div>

        <div className="bg-white border border-[#1E1E1C]/10 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#1E1E1C]/60 mb-2">
            <span>Average Order Value</span>
            <ShoppingBag className="w-4 h-4 text-[#6E7F29]" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1E1E1C]">
            {formatZar(aov)}
          </p>
          <p className="text-xs text-[#1E1E1C]/60 mt-1 tabular-nums">
            Repeat buyer rate: {repeatRate}%
          </p>
        </div>

        <div className="bg-white border border-[#1E1E1C]/10 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#1E1E1C]/60 mb-2">
            <span>View-to-Order Rate</span>
            <Activity className="w-4 h-4 text-[#6E7F29]" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1E1E1C]">
            {funnel.conversionRate}%
          </p>
          <p className="text-xs text-[#1E1E1C]/60 mt-1 tabular-nums">
            {funnel.views + funnel.quickViews} product views · {funnel.addToCart} bag adds
          </p>
        </div>

        <div className="bg-white border border-[#1E1E1C]/10 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-[#1E1E1C]/60 mb-2">
            <span>Lead & Engagement Touchpoints</span>
            <MessageCircle className="w-4 h-4 text-[#6E7F29]" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#1E1E1C]">
            {funnel.whatsappClicks + enquiries.length + subscribersCount}
          </p>
          <p className="text-xs text-[#1E1E1C]/60 mt-1 tabular-nums">
            {funnel.whatsappClicks} WhatsApp · {enquiries.length} enquiries · {subscribersCount}{' '}
            subscribers
          </p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 6-Month Revenue & Orders SVG Chart */}
        <div className="lg:col-span-7 bg-white border border-[#1E1E1C]/10 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-serif text-lg font-medium">Monthly Revenue Velocity (ZAR)</h3>
              <p className="text-xs text-[#1E1E1C]/60">
                Hover bars to inspect monthly revenue and order counts
              </p>
            </div>
            {hoveredBarIdx !== null && monthlySeries[hoveredBarIdx] && (
              <div className="text-right font-mono text-xs bg-[#EFECE6] px-3 py-1.5 rounded-lg tabular-nums">
                <span className="font-semibold">{monthlySeries[hoveredBarIdx].label}: </span>
                <span>{formatZar(monthlySeries[hoveredBarIdx].revenue)}</span>
                <span className="text-[#1E1E1C]/60">
                  {' '}
                  ({monthlySeries[hoveredBarIdx].count} orders)
                </span>
              </div>
            )}
          </div>

          <div className="h-60 w-full">
            <svg viewBox="0 0 600 220" className="w-full h-full overflow-visible">
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = 180 - t * 150;
                return (
                  <g key={t}>
                    <line
                      x1="48"
                      y1={y}
                      x2="585"
                      y2={y}
                      stroke="#1E1E1C"
                      strokeOpacity="0.08"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="42"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#1E1E1C]/45 text-[10px] font-mono"
                    >
                      {Math.round((maxMonthlyRev * t) / 1000)}k
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {monthlySeries.map((bucket, idx) => {
                const barW = 46;
                const x = 76 + idx * 84;
                const h = Math.max(4, (bucket.revenue / maxMonthlyRev) * 150);
                const y = 180 - h;
                const active = hoveredBarIdx === idx;
                return (
                  <g
                    key={bucket.key}
                    onMouseEnter={() => setHoveredBarIdx(idx)}
                    onMouseLeave={() => setHoveredBarIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="6"
                      fill={active ? '#B84A14' : '#6E7F29'}
                      opacity={bucket.revenue === 0 ? 0.25 : 0.92}
                    />
                    <text
                      x={x + barW / 2}
                      y="202"
                      textAnchor="middle"
                      className="fill-[#1E1E1C]/70 text-[11px] font-medium"
                    >
                      {bucket.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Customer Engagement Funnel */}
        <div className="lg:col-span-5 bg-white border border-[#1E1E1C]/10 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="font-serif text-lg font-medium">Customer Engagement Funnel</h3>
            <p className="text-xs text-[#1E1E1C]/60">
              Live progression from showroom discovery to completed order
            </p>
          </div>

          <div className="space-y-3.5">
            {[
              { label: 'Product Views & Quick Views', count: funnel.views + funnel.quickViews, color: '#1E1E1C' },
              { label: 'Added to Shopping Bag', count: funnel.addToCart, color: '#D4A359' },
              { label: 'Checkout Initiated', count: funnel.checkoutStart, color: '#B84A14' },
              { label: 'Orders Placed / Completed', count: funnel.purchases, color: '#6E7F29' },
            ].map((step) => {
              const widthPct = Math.max(6, Math.round((step.count / funnel.maxStep) * 100));
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1E1E1C]">{step.label}</span>
                    <span className="font-mono font-semibold tabular-nums">{step.count}</span>
                  </div>
                  <div className="h-2.5 bg-[#EFECE6] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${widthPct}%`, backgroundColor: step.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#1E1E1C]/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E1E1C]/60 mb-2.5">
              Most Engaged Showroom Pieces
            </p>
            {funnel.topViewed.length === 0 ? (
              <p className="text-xs text-[#1E1E1C]/55">
                Product view telemetry will populate here as shoppers browse the catalogue.
              </p>
            ) : (
              <div className="space-y-2">
                {funnel.topViewed.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs py-1 border-b border-[#1E1E1C]/6 last:border-b-0"
                  >
                    <span className="truncate pr-3 font-medium text-[#1E1E1C]">{item.name}</span>
                    <span className="font-mono text-[#1E1E1C]/65 shrink-0 tabular-nums">
                      <Eye className="w-3 h-3 inline mr-1" />
                      {item.views} · {item.adds} adds
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Revenue, Payment Mix, Top SKUs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#1E1E1C]/10 rounded-xl p-6 space-y-4">
          <h3 className="font-serif text-lg font-medium">Revenue by Category</h3>
          <div className="space-y-3.5">
            {categoryBreakdown.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1E1E1C]">{cat.category}</span>
                  <span className="font-mono tabular-nums text-[#1E1E1C]/75">
                    {formatZar(cat.revenue)} ({cat.share}%)
                  </span>
                </div>
                <div className="h-2 bg-[#EFECE6] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#6E7F29] rounded-full"
                    style={{ width: `${Math.max(cat.share, cat.revenue > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#1E1E1C]/10 rounded-xl p-6 space-y-4">
          <h3 className="font-serif text-lg font-medium">Payment Channel Split</h3>
          <div className="space-y-3">
            {paymentMix.map((pm) => (
              <div
                key={pm.method}
                className="flex items-center justify-between py-2 border-b border-[#1E1E1C]/8 last:border-b-0 text-xs"
              >
                <div>
                  <p className="font-medium text-[#1E1E1C]">{pm.label}</p>
                  <p className="text-[#1E1E1C]/60 tabular-nums">{pm.count} orders</p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="font-semibold">{formatZar(pm.total)}</p>
                  <p className="text-[#1E1E1C]/55">{pm.pct}%</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#1E1E1C]/10 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-medium">Top Performing Pieces</h3>
            <ArrowUpRight className="w-4 h-4 text-[#6E7F29]" />
          </div>
          <div className="space-y-2.5">
            {topSkus.map((sku) => (
              <div
                key={sku.name}
                className="flex items-center justify-between py-1.5 border-b border-[#1E1E1C]/8 last:border-b-0 text-xs"
              >
                <div className="min-w-0 pr-3">
                  <p className="font-medium text-[#1E1E1C] truncate">{sku.name}</p>
                  <p className="text-[#1E1E1C]/55 tabular-nums">
                    {sku.units} sold · {sku.stock} in stock
                  </p>
                </div>
                <span className="font-mono font-semibold tabular-nums shrink-0">
                  {formatZar(sku.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audience Snapshot */}
      <div className="bg-[#EFECE6]/75 border border-[#1E1E1C]/10 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2.5">
          <Users className="w-4 h-4 text-[#6E7F29]" />
          <span>
            <strong>{subscribersCount}</strong> newsletter subscribers &{' '}
            <strong>{enquiries.filter((e) => e.status === 'New').length}</strong> open showroom
            enquiries awaiting follow-up.
          </span>
        </div>
        <span className="font-mono text-[#1E1E1C]/65">Currency: ZAR</span>
      </div>
    </div>
  );
};
