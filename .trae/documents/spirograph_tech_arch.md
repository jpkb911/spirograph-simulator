## 1. 架构设计

```mermaid
graph TD
  A[用户浏览器] --> B[React前端应用]
  B --> C[Canvas API]
  C --> D[轨迹绘制引擎]
  
  subgraph "前端层"
    B
    C
    D
  end
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript@5 + Vite
- **样式方案**：Tailwind CSS@3 + CSS Modules
- **初始化工具**：vite-init
- **Canvas库**：原生Canvas API + CanvasRenderingContext2D
- **动画引擎**：requestAnimationFrame + 自定义数学计算
- **状态管理**：React Hooks (useState, useEffect, useRef)
- **构建工具**：Vite@5
- **开发语言**：TypeScript

## 3. 路由定义

| 路由路径 | 用途 |
|---------|------|
| / | 主绘制页面，万花尺模拟器核心功能 |
| /guide | 使用说明页面，提供操作指南和创作技巧 |

## 4. 核心组件架构

### 4.1 主要组件结构
```typescript
// 主应用组件
interface AppProps {}
interface AppState {
  currentRoute: string;
}

// 万花尺绘制组件
interface SpirographCanvasProps {
  width: number;
  height: number;
  isAnimating: boolean;
}

// 控制面板组件
interface ControlPanelProps {
  gearParams: GearParameters;
  onGearChange: (params: GearParameters) => void;
  onAnimationToggle: () => void;
  onCanvasClear: () => void;
  onImageSave: () => void;
}

// 齿轮参数接口
interface GearParameters {
  outerGearTeeth: number;  // 主齿轮齿数 (5-50)
  innerGearTeeth: number;   // 副齿轮齿数 (5-50)
  holeDistance: number;     // 孔位距离 (0.1-0.9)
  rotationSpeed: number;    // 转速 (0.1-2.0)
  trailColor: string;       // 轨迹颜色 (HEX)
  trailWidth: number;       // 轨迹粗细 (1-10)
}

// 轨迹点接口
interface TrailPoint {
  x: number;
  y: number;
  timestamp: number;
}
```

### 4.2 数学计算核心
```typescript
// 万花尺轨迹计算类
class SpirographCalculator {
  // 计算轨迹点坐标
  static calculatePoint(
    outerRadius: number,
    innerRadius: number,
    holeDistance: number,
    angle: number
  ): { x: number; y: number } {
    const R = outerRadius;
    const r = innerRadius;
    const d = holeDistance * r;
    const t = angle;
    
    const x = (R - r) * Math.cos(t) + d * Math.cos((R - r) * t / r);
    const y = (R - r) * Math.sin(t) - d * Math.sin((R - r) * t / r);
    
    return { x, y };
  }
  
  // 计算完成一圈所需的角度
  static calculateCycleAngle(outerTeeth: number, innerTeeth: number): number {
    const gcd = this.gcd(outerTeeth, innerTeeth);
    return 2 * Math.PI * innerTeeth / gcd;
  }
  
  // 最大公约数计算
  private static gcd(a: number, b: number): number {
    return b === 0 ? a : this.gcd(b, a % b);
  }
}
```

### 4.3 Canvas绘制引擎
```typescript
// Canvas绘制管理器
class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private trail: TrailPoint[] = [];
  
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.setupCanvas();
  }
  
  // 绘制齿轮
  drawGear(x: number, y: number, radius: number, teeth: number, color: string): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    
    // 绘制齿轮外圈和齿
    for (let i = 0; i < teeth; i++) {
      const angle = (i / teeth) * 2 * Math.PI;
      const nextAngle = ((i + 1) / teeth) * 2 * Math.PI;
      
      const toothHeight = radius * 0.1;
      const outerRadius = radius + toothHeight;
      
      const x1 = x + radius * Math.cos(angle);
      const y1 = y + radius * Math.sin(angle);
      const x2 = x + outerRadius * Math.cos(angle + 0.05);
      const y2 = y + outerRadius * Math.sin(angle + 0.05);
      const x3 = x + outerRadius * Math.cos(nextAngle - 0.05);
      const y3 = y + outerRadius * Math.sin(nextAngle - 0.05);
      const x4 = x + radius * Math.cos(nextAngle);
      const y4 = y + radius * Math.sin(nextAngle);
      
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.arc(x, y, outerRadius, angle + 0.05, nextAngle - 0.05);
      this.ctx.lineTo(x4, y4);
      this.ctx.arc(x, y, radius, nextAngle, angle);
    }
    
    this.ctx.stroke();
  }
  
  // 绘制轨迹
  drawTrail(points: TrailPoint[], color: string, width: number): void {
    if (points.length < 2) return;
    
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    
    this.ctx.beginPath();
    this.ctx.moveTo(points[0].x, points[0].y);
    
    for (let i = 1; i < points.length; i++) {
      this.ctx.lineTo(points[i].x, points[i].y);
    }
    
    this.ctx.stroke();
  }
  
  // 清空画布
  clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
  
  // 保存为图片
  saveAsImage(): void {
    const link = document.createElement('a');
    link.download = `spirograph_${Date.now()}.png`;
    link.href = this.canvas.toDataURL();
    link.click();
  }
  
  private setupCanvas(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);
    
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
  }
}
```

## 5. 性能优化策略

### 5.1 Canvas性能优化
- 使用`requestAnimationFrame`实现流畅动画
- 轨迹点采样优化，避免过多点造成性能问题
- 使用离屏Canvas预渲染静态元素（齿轮）
- 实现轨迹点的动态清理，限制最大轨迹长度

### 5.2 内存管理
- 及时清理不再使用的轨迹点数据
- 使用对象池复用频繁创建的对象
- 避免在动画循环中创建新对象

### 5.3 响应式优化
- Canvas尺寸根据容器大小自动调整
- 使用`ResizeObserver`监听容器尺寸变化
- 高DPI屏幕适配，确保绘制清晰度

## 6. 浏览器兼容性

### 6.1 支持的浏览器
- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

### 6.2 必需特性
- Canvas 2D API
- requestAnimationFrame
- ES6+ 语法支持
- CSS Grid 和 Flexbox

### 6.3 降级处理
- 不支持Canvas的浏览器显示友好的提示信息
- 提供静态图片示例展示万花尺效果
- 建议使用现代浏览器获得最佳体验