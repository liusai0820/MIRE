import ExcelJS from "exceljs";
import type { Project, ProjectPage } from "@/types";

const McKINSEY_BLUE = "#00205B";
const ACCENT_TEAL = "#00A3A1";

export const buildReportHtml = ({
  project,
  steps,
}: {
  project: Project;
  steps: any[];
}) => {
  const safeTitle = project.title ?? "McKinsey 分析报告";
  const step1 = steps.find((s) => s.step_number === 1)?.output_data || {};
  const step2 = steps.find((s) => s.step_number === 2)?.output_data || {};
  const step3 = steps.find((s) => s.step_number === 3)?.output_data || {};
  const step4 = steps.find((s) => s.step_number === 4)?.output_data || {};

  const issueTree = step2.issue_tree || [];
  const hypotheses = step3.hypotheses || [];
  const searchLogs = step3.search_logs || [];
  const argumentation = step4.argumentation || [];

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Microsoft YaHei', 'Segoe UI', Arial, sans-serif;
      background: #f5f5f5;
      color: #333;
      line-height: 1.6;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 40px 20px;
    }

    /* 封面页 */
    .cover-page {
      background: linear-gradient(135deg, ${McKINSEY_BLUE} 0%, #003580 100%);
      color: white;
      padding: 100px 60px;
      border-radius: 16px;
      margin-bottom: 40px;
      box-shadow: 0 10px 40px rgba(0, 32, 91, 0.3);
    }

    .cover-page h1 {
      font-size: 48px;
      font-weight: 700;
      margin-bottom: 20px;
      letter-spacing: -0.5px;
    }

    .cover-page .subtitle {
      font-size: 18px;
      opacity: 0.9;
      margin-bottom: 40px;
    }

    .cover-page .meta {
      font-size: 14px;
      opacity: 0.8;
    }

    /* 卡片样式 */
    .card {
      background: white;
      border-radius: 12px;
      padding: 40px;
      margin-bottom: 30px;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
    }

    .card-header {
      background: ${McKINSEY_BLUE};
      color: white;
      padding: 16px 24px;
      border-radius: 8px 8px 0 0;
      margin: -40px -40px 30px -40px;
      font-size: 24px;
      font-weight: 600;
      border-left: 6px solid ${ACCENT_TEAL};
    }

    .section-title {
      font-size: 20px;
      font-weight: 600;
      color: ${McKINSEY_BLUE};
      margin-bottom: 20px;
      padding-bottom: 10px;
      border-bottom: 3px solid ${ACCENT_TEAL};
    }

    /* 问题定义样式 */
    .definition-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 30px;
      margin-top: 20px;
    }

    .definition-box {
      padding: 20px;
      border-radius: 8px;
      border: 2px solid #e0e0e0;
    }

    .definition-box.positive {
      border-left: 6px solid #10b981;
      background: #f0fdf4;
    }

    .definition-box.negative {
      border-left: 6px solid #ef4444;
      background: #fef2f2;
    }

    .definition-box h3 {
      font-size: 16px;
      font-weight: 600;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .definition-box p {
      color: #555;
      line-height: 1.8;
    }

    /* Issue Tree 样式 */
    .issue-tree {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 20px;
      margin-top: 20px;
    }

    .issue-node {
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border: 2px solid #e0e7ff;
      border-radius: 12px;
      padding: 20px;
      transition: all 0.3s ease;
    }

    .issue-node:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 24px rgba(0, 32, 91, 0.15);
      border-color: ${ACCENT_TEAL};
    }

    .issue-node h3 {
      font-size: 16px;
      font-weight: 600;
      color: ${McKINSEY_BLUE};
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 2px solid ${ACCENT_TEAL};
    }

    .sub-issues {
      list-style: none;
    }

    .sub-issues li {
      padding: 8px 12px;
      margin-bottom: 8px;
      background: white;
      border-radius: 6px;
      font-size: 14px;
      color: #555;
      border-left: 3px solid #e0e0e0;
    }

    /* 假设列表样式 */
    .hypothesis-list {
      display: grid;
      gap: 20px;
      margin-top: 20px;
    }

    .hypothesis-item {
      background: linear-gradient(to right, #ffffff 0%, #f9fafb 100%);
      border-left: 5px solid ${ACCENT_TEAL};
      padding: 20px 24px;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    }

    .hypothesis-item h3 {
      font-size: 18px;
      font-weight: 600;
      color: ${McKINSEY_BLUE};
      margin-bottom: 10px;
    }

    .hypothesis-item p {
      color: #666;
      line-height: 1.8;
    }

    /* 搜索关键词样式 */
    .search-keywords {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 20px;
      padding: 20px;
      background: #f8fafc;
      border-radius: 8px;
    }

    .keyword-tag {
      background: ${McKINSEY_BLUE};
      color: white;
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 500;
    }

    /* 论证路径样式 */
    .argumentation-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 24px;
      margin-top: 20px;
    }

    .argument-card {
      background: white;
      border: 2px solid #e5e7eb;
      border-radius: 12px;
      padding: 24px;
      transition: all 0.3s ease;
    }

    .argument-card:hover {
      border-color: ${ACCENT_TEAL};
      box-shadow: 0 8px 20px rgba(0, 163, 161, 0.15);
    }

    .argument-card h3 {
      font-size: 17px;
      font-weight: 600;
      color: ${McKINSEY_BLUE};
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 2px solid ${ACCENT_TEAL};
    }

    .argument-detail {
      margin-bottom: 12px;
    }

    .argument-detail strong {
      color: #555;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .argument-detail p {
      color: #666;
      margin-top: 4px;
      line-height: 1.7;
    }

    .info-box {
      margin-top: 24px;
      padding: 20px;
      background: #fafafa;
      border-radius: 8px;
    }

    .info-box strong {
      color: ${McKINSEY_BLUE};
    }

    .info-box p {
      margin-top: 8px;
      color: #555;
    }

    /* 页脚 */
    .footer {
      text-align: center;
      padding: 40px 20px;
      color: #999;
      font-size: 14px;
    }

    .divider {
      height: 4px;
      background: linear-gradient(to right, ${McKINSEY_BLUE}, ${ACCENT_TEAL});
      border-radius: 2px;
      margin: 40px 0;
    }

    .empty-state {
      color: #999;
      text-align: center;
      padding: 40px;
      font-style: italic;
    }

    @media print {
      .card {
        page-break-inside: avoid;
      }
    }

    @media (max-width: 768px) {
      .definition-grid {
        grid-template-columns: 1fr;
      }
      .cover-page {
        padding: 60px 30px;
      }
      .cover-page h1 {
        font-size: 32px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- 封面页 -->
    <div class="cover-page">
      <h1>${safeTitle}</h1>
      <div class="subtitle">McKinsey 风格商业分析报告</div>
      <div class="meta">
        生成日期：${new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}
      </div>
    </div>

    <!-- Step 1: 问题定义 -->
    <div class="card">
      <div class="card-header">STEP 1 - 问题定义</div>
      <div class="definition-grid">
        <div class="definition-box positive">
          <h3><span>✅</span> 核心目标</h3>
          <p>${step1.goal || '未定义'}</p>
        </div>
        <div class="definition-box negative">
          <h3><span>❌</span> 排除范围</h3>
          <p>${step1.non_goal || '未定义'}</p>
        </div>
      </div>
      ${step1.scope ? `
        <div class="info-box">
          <strong>研究范围：</strong>
          <p>${step1.scope}</p>
        </div>
      ` : ''}
      ${step1.deliverables ? `
        <div class="info-box">
          <strong>交付物：</strong>
          <p>${step1.deliverables}</p>
        </div>
      ` : ''}
    </div>

    <div class="divider"></div>

    <!-- Step 2: Issue Tree -->
    <div class="card">
      <div class="card-header">STEP 2 - Issue Tree (MECE 拆解)</div>
      ${issueTree.length > 0 ? `
        <div class="issue-tree">
          ${issueTree.map((node: any) => `
            <div class="issue-node">
              <h3>${node.title}</h3>
              ${node.sub_issues && node.sub_issues.length > 0 ? `
                <ul class="sub-issues">
                  ${node.sub_issues.map((sub: any) => `
                    <li>${sub.title}</li>
                  `).join('')}
                </ul>
              ` : '<p class="empty-state">无子分支</p>'}
            </div>
          `).join('')}
        </div>
      ` : '<p class="empty-state">暂无 Issue Tree 数据</p>'}
    </div>

    <div class="divider"></div>

    <!-- Step 3: 研究假设 -->
    <div class="card">
      <div class="card-header">STEP 3 - 研究假设</div>
      ${hypotheses.length > 0 ? `
        <div class="hypothesis-list">
          ${hypotheses.map((h: any, index: number) => `
            <div class="hypothesis-item">
              <h3>${index + 1}. ${h.title}</h3>
              <p>${h.detail}</p>
            </div>
          `).join('')}
        </div>
      ` : '<p class="empty-state">暂无研究假设</p>'}

      ${searchLogs.length > 0 ? `
        <div style="margin-top: 40px;">
          <div class="section-title">搜索关键词</div>
          <div class="search-keywords">
            ${searchLogs.map((log: string) => `
              <span class="keyword-tag">${log}</span>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <div class="divider"></div>

    <!-- Step 4: 论证路径 -->
    <div class="card">
      <div class="card-header">STEP 4 - 论证路径设计</div>
      ${argumentation.length > 0 ? `
        <div class="argumentation-grid">
          ${argumentation.map((arg: any) => `
            <div class="argument-card">
              <h3>${arg.claim}</h3>
              <div class="argument-detail">
                <strong>所需证据</strong>
                <p>${arg.evidence}</p>
              </div>
              <div class="argument-detail">
                <strong>论证方法</strong>
                <p>${arg.method}</p>
              </div>
            </div>
          `).join('')}
        </div>
      ` : '<p class="empty-state">暂无论证路径</p>'}
    </div>

    <div class="footer">
      <p>本报告由 McKinsey Consultant SaaS 自动生成</p>
      <p style="margin-top: 8px; color: #ccc;">MECE Insight Report Engine</p>
    </div>
  </div>
</body>
</html>`;
};

export const buildExcel = async ({
  project,
  pages,
}: {
  project: Project;
  pages: ProjectPage[];
}) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Report Data");

  sheet.columns = [
    { header: "Page #", key: "page_number", width: 10 },
    { header: "Title", key: "title", width: 30 },
    { header: "Layout", key: "layout_type", width: 18 },
    { header: "Chart", key: "chart_type", width: 18 },
    { header: "Requirements", key: "content_requirements", width: 40 },
    { header: "Sources", key: "data_sources", width: 40 },
  ];

  pages
    .sort((a, b) => a.page_number - b.page_number)
    .forEach((page) => {
      sheet.addRow({
        page_number: page.page_number,
        title: page.title,
        layout_type: page.layout_type,
        chart_type: page.chart_type,
        content_requirements: JSON.stringify(page.content_requirements ?? {}),
        data_sources: (page.data_sources ?? []).join("\n"),
      });
    });

  const meta = workbook.addWorksheet("Meta");
  meta.addRow(["Project", project.title]);
  meta.addRow(["Industry", project.industry ?? "-"]);
  meta.addRow(["Exported At", new Date().toISOString()]);

  return workbook.xlsx.writeBuffer();
};
