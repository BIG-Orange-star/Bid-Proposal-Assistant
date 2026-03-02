const { Document, Packer, Paragraph, TextRun, AlignmentType } = require('docx');
const fs = require('fs');

// 创建文档
const doc = new Document({
  styles: {
    default: {
      document: {
        run: {
          font: "Arial",
          size: 24 // 12pt
        }
      }
    },
    paragraphStyles: [
      {
        id: "Title",
        name: "Title",
        basedOn: "Normal",
        run: {
          size: 44,
          bold: true,
          color: "000000",
          font: "Arial"
        },
        paragraph: {
          spacing: {
            before: 240,
            after: 120
          },
          alignment: AlignmentType.CENTER
        }
      }
    ]
  },
  sections: [
    {
      properties: {
        page: {
          margin: {
            top: 1440,
            right: 1440,
            bottom: 1440,
            left: 1440
          }
        }
      },
      children: [
        // 标题
        new Paragraph({
          heading: "Title",
          children: [new TextRun("复工通知")]
        }),
        
        // 日期
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [new TextRun(new Date().toLocaleDateString('zh-CN'))]
        }),
        
        // 空行
        new Paragraph({ children: [new TextRun("")] }),
        
        // 正文第一段
        new Paragraph({
          children: [new TextRun("各位同事：")]
        }),
        
        // 正文内容
        new Paragraph({
          children: [new TextRun("根据公司安排，我们将于2024年2月18日（农历正月初九）正式复工。为确保复工工作顺利进行，现就相关事项通知如下：")]
        }),
        
        // 空行
        new Paragraph({ children: [new TextRun("")] }),
        
        // 复工时间
        new Paragraph({
          children: [new TextRun("一、复工时间")]
        }),
        
        new Paragraph({
          children: [new TextRun("2024年2月18日（星期日）起恢复正常工作，工作时间为：上午9:00-12:00，下午13:30-17:30。")]
        }),
        
        // 空行
        new Paragraph({ children: [new TextRun("")] }),
        
        // 注意事项
        new Paragraph({
          children: [new TextRun("二、注意事项")]
        }),
        
        new Paragraph({
          children: [new TextRun("1. 请各位同事提前安排好工作和生活，确保按时到岗。")]
        }),
        
        new Paragraph({
          children: [new TextRun("2. 复工前请检查个人工作设备，确保能够正常使用。")]
        }),
        
        new Paragraph({
          children: [new TextRun("3. 如有特殊情况无法按时复工，请提前向部门负责人请假。")]
        }),
        
        new Paragraph({
          children: [new TextRun("4. 请保持办公区域整洁，遵守公司各项规章制度。")]
        }),
        
        // 空行
        new Paragraph({ children: [new TextRun("")] }),
        
        // 结尾
        new Paragraph({
          children: [new TextRun("新的一年，让我们携手共进，为公司的发展贡献自己的力量！")]
        }),
        
        // 空行
        new Paragraph({ children: [new TextRun("")] }),
        
        // 落款
        new Paragraph({
          children: [new TextRun("人力资源部")]
        })
      ]
    }
  ]
});

// 生成并保存文档
Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("复工通知.docx", buffer);
  console.log("复工通知文档已生成！");
});
