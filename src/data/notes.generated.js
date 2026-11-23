/* =========================================================
 *  ⚠ 本文件由 tools/build-blog.mjs 从 blog/ 文件夹自动生成，手改会被覆盖！
 *
 *  想加笔记 → 在 blog/ 里新建 .md 文件（用 Obsidian 写最方便）
 *  想改分类 → 放进 blog/ 下不同的子文件夹，或写 category: 字段
 *  想改内容 → 改 blog/ 里对应的 .md 文件，然后运行 npm run sync
 *
 *  生成时间：2026/11/23 17:22:44
 *  共 22 篇（另有 5 篇标了 draft 未发布）
 * ======================================================= */
export default [
  {
    id: "求最大公约数以及最小公倍数",
    title: "求最大公约数以及最小公倍数",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-11-23",
    summary: "求最大公约数以及最小公倍数",
    content: "# 整体代码\n```c\n#include <stdio.h>  \n#include <ctype.h>  \n#include <math.h>  \nint main() {  \n  int m,n;  \n  int c;  \n  \n  scanf(\"%d%d\",&m,&n);  \n  int a=m;  \n  int b=n;  \n  \n  /*辗转相除法 (欧几里得算法)  \n  首先将两个数进行模运算，即a%b  \n  ① 当a能被b整除时即 a%b == θ，直接返回 b，b就是最大公约数。  \n  例如，a=12，b=6，a%b=0，b=6就是这两个数的最大公约数。  \n  ② 当a不能被b整除时 a%b != 0，则进行辗转相除。  \n  用第三个变量来接收 a%b，即 c = a%b，用 a 来接收 b的值，用 b 来接收 c 的值。③ 重复上述①和②*/  \n  if (m%n==0) {  \n    printf(\"%d\",n);  \n  }  \n  else {  \n    while (m%n!=0) {  \n      c=m%n;  \n      m=n;  \n      n=c;  \n    }  \n    printf(\"%d \",n);  \n  }  \n  \n  /*求两个数的最小公倍数  \n  关于最小公倍数与最大公约数，有这样的定理：最小公倍数×最大公约数=两数的乘积。  \n  即：最小公倍数=两数的乘积÷最大公约数*/  \n  int t;  \n  t=a*b/n;  \n  printf(\"%d\",t);  \n  \n  return 0;  \n}\n```\n\n# 最大共公约数\n## **常用方法**\n- **“辗转相除法”**，又名**欧几里得算法**\n ### 如下\n- 设两数为a和b(a>b)，用a除以b，得a÷b=q……….r，若r=0，则最大公约数为b；若r≠0,则再用          b÷r，得b÷r=q……..r'，若r'=0，则最大公约数为r'，若r'≠0，则继续用r÷r'………..直到能够整            除为止，此时的除数即为最大公约数。\n ### 例如\n- a=99，b=18。a÷b=99÷18=5.………..9不能整除，则继续b÷r=18÷9=2可以整除，则此时的              除数9即为a和b两数的最大公约数。\n ### 代码\n```c\n- int main() {  \n  int m,n;  \n  int c;  \n  \n  scanf(\"%d%d\",&m,&n);  \n  int a=m;  \n  int b=n;  \n  \n  /*辗转相除法 (欧几里得算法)  \n  首先将两个数进行模运算，即a%b  \n  ① 当a能被b整除时即 a%b == θ，直接返回 b，b就是最大公约数。  \n  例如，a=12，b=6，a%b=0，b=6就是这两个数的最大公约数。  \n  ② 当a不能被b整除时 a%b != 0，则进行辗转相除。  \n  用第三个变量来接收 a%b，即 c = a%b，用 a 来接收 b的值，用 b 来接收 c 的值。③ 重复上述①和②*/  \n  if (m%n==0) {  \n    printf(\"%d\",n);  \n  }  \n  else {  \n    while (m%n!=0) {  \n      c=m%n;  \n      m=n;  \n      n=c;  \n    }  \n    printf(\"%d \",n);  \n  }\n\n```\n\n# 最小公倍数\n## 方法\n- 关于最小公倍数与最大公约数，有这样的定理：最小公倍数×最大公约数=两数的乘积。\n- 即：最小公倍数=两数的乘积÷最大公约数\n### 代码\n```c\n/*求两个数的最小公倍数  \n关于最小公倍数与最大公约数，有这样的定理：最小公倍数×最大公约数=两数的乘积。  \n即：最小公倍数=两数的乘积÷最大公约数*/  \nint t;  \nt=a*b/n;  \nprintf(\"%d\",t);\n```"
  },
  {
    id: "输出最大的字符串",
    title: "输出最大的字符串",
    category: "c语言学习",
    tags: [],
    date: "2026-11-23",
    summary: "",
    content: ">输入n个字符串，找到最大的字符串，然后将该字符串中的小写字母换成大写字母\n\n```c\n#include <stdio.h>  \n#include <string.h>  \n#include <ctype.h>  \nint main(void) {  \n    char str[100][100];  \n    int n;  \n    scanf(\"%d\", &n);  \n    getchar();  //读掉末尾的换行‘\\n’\n\t  //去掉fgets读到的‘\\n’\n    for (int i = 0; i < n; i++) {  \n        fgets(str[i], sizeof(str[i]), stdin);  \n        int len = strlen(str[i]);  \n        if (len > 0 && str[i][len - 1] == '\\n') {  \n            str[i][len - 1] = '\\0';  \n        }  \n    }  \n  \n    int len = strlen(str[0]);  \n\t   //字符串之间的比较，大的往后放\n    for (int i = 0; i < len; i++) {  \n        for (int j = 0; j < len-1-i; j++) {  \n            if (strcmp(str[j], str[j+1]) > 0) {  \n                char tmp[100];  \n                strcpy(tmp, str[j]);  \n                strcpy(str[j], str[j+1]);  \n                strcpy(str[j+1], tmp);  \n            }  \n        }  \n    }  \n\t    //把所有小写字符转大写\n    for (int i = 0; i < n; i++) {  \n        for (int j = 0; str[i][j]!='\\0'; j++) {  \n            if (islower(str[i][j])) {  \n                str[i][j] = toupper(str[i][j]);  \n            }  \n        }  \n    }  \n\t    //输出最后也就是最大的那一行字符串\n    for (int i = 0; i < n; i++) {  \n        if (i=n-1) {  \n            printf(\"%s\", str[i]);  \n        }  \n        else {  \n            ;  \n        }  \n    }  \n    return 0;  \n}\n```"
  },
  {
    id: "maya",
    title: "Maya",
    category: "未分类",
    tags: [],
    date: "2026-11-23",
    summary: "",
    content: "### 🛠️ 基础工具与操作\n\n这些是使用频率最高的基础快捷键，建议优先掌握[](https://help.autodesk.com/cloudhelp/2025/CHS/Maya-KeyboardShortcuts/files/GUID-30CACC9D-8FBE-4B85-8A8F-C5ADF32DDD4E.htm)。\n\n| 快捷键          | 功能      |\n| ------------ | ------- |\n| **Q**        | 选择工具    |\n| **W**        | 移动工具    |\n| **E**        | 旋转工具    |\n| **R**        | 缩放工具    |\n| **Ctrl + Z** | 撤销      |\n| **Ctrl + Y** | 重做      |\n| **G**        | 重复上一次操作 |\n| **Ctrl + D** | 复制对象    |\n| **F**        | 框显当前选择  |\n| **A**        | 框显全部    |\n\n### 🎯 选择模式与组件切换\n\n快速在对象和不同的组件（点、线、面）模式间切换，是建模流畅度的关键。\n\n|快捷键|功能|\n|---|---|\n|**F8**|在**对象模式**和**组件模式**间切换|\n|**F9**|进入**顶点**选择模式|\n|**F10**|进入**边**选择模式|\n|**F11**|进入**面**选择模式|\n|**Ctrl + F9/F10/F11**|将当前多边形选择转化为顶点/边/面|\n\n### ⚡ 核心建模操作\n\n这些快捷键直接对应建模命令，能显著加快操作速度。\n\n|快捷键|功能|备注|\n|---|---|---|\n|**Ctrl + E**|**挤出**（Extrude）|选中面或边后使用|\n|**Ctrl + B**|**倒角**（Bevel）|用于边或面|\n|**Ctrl + Shift + R**|**插入循环边**（Insert Edge Loop）|在多边形上添加循环边|\n|**M**|**合并顶点**（Merge Vertex）|在顶点模式下使用|\n|**Shift + 右键**|打开**建模标记菜单**|可快速访问挤出、倒角、合并、插入循环边等常用命令|\n\n### 🖱️ 视图导航与显示\n\n熟练控制视图是3D建模的基础，这些操作主要依靠 `Alt` 键配合鼠标完成。\n\n|操作|功能|\n|---|---|\n|**Alt + 左键拖动**|旋转/翻滚视图|\n|**Alt + 中键拖动**|平移视图|\n|**Alt + 右键拖动**|缩放/推拉视图|\n|**空格键**|切换单视图/四视图模式|\n\n在显示模式方面，**数字键 1-7** 可以快速切换不同的着色和显示质量，例如按 **4** 显示线框，按 **5** 显示着色，按 **6** 显示带纹理的着色。\n\n### 💡 实用技巧\n\n- **重复操作**：完成一次挤出后，使用 **G** 键可以重复该操作，非常适合制作阶梯或重复的结构。\n    \n- **自定义快捷键**：如果某些命令没有默认快捷键，你可以在 **窗口 > 设置/首选项 > 热键编辑器** 中根据自己的习惯进行设置。"
  },
  {
    id: "strxxx",
    title: "strxxx",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-11-21",
    summary: "strxxx",
    cover: "media/notes/p3.png",
    content: "### 一、 求长度\n\n#### 1. `strlen` (String Length)\n\n- **作用**：计算字符串的长度。\n    \n- **关键点**：从起始位置开始数，**遇到 `\\0` 就停止**，返回的数值不包含 `\\0`。\n    \n- **示例**：`char s[] = \"hello\";`，`strlen(s)` 的结果是 `5`。\n    \n\n---\n\n### 二、 复制 (Copy)\n\n#### 2. `strcpy` (String Copy)\n\n- **作用**：把源字符串（包括 `\\0`）完整地复制到目标字符数组中。\n    \n- **危险点**：**极其危险！** 它不检查目标数组够不够大，如果目标数组太小，会导致**缓冲区溢出（Buffer Overflow）**。\n    \n\n#### 3. `strncpy` (String 'n' Copy)\n\n- **作用**：安全版的复制，只复制前 `n` 个字符。\n    \n- **关键点**：如果源字符串长度小于 `n`，它会在后面用 `\\0` 补齐。**但注意**，如果源字符串长度大于等于 `n`，它**不会**在目标末尾自动加 `\\0`，需要你手动加。\n    \n\n---\n\n### 三、 拼接 (Concatenate)\n\n#### 4. `strcat` (String Concatenate)\n\n- **作用**：把源字符串追加到目标字符串的**末尾**（会覆盖目标原本的 `\\0`）。\n    \n- **危险点**：同样不检查目标数组剩余空间，容易溢出。\n    \n\n#### 5. `strncat` (String 'n' Concatenate)\n\n- **作用**：安全版的拼接，最多只把源字符串的前 `n` 个字符拼接到目标末尾。\n    \n- **关键点**：它会自动在拼接后的末尾加上 `\\0`，非常安全。\n    \n\n---\n\n### 四、 比较 (Compare)\n\n#### 6. `strcmp` (String Compare)\n\n- **作用**：按 ASCII 码值，**逐字符**比较两个字符串。\n    \n- **返回值**：\n    \n    - 相等：返回 `0`\n        \n    - 字符串1 > 字符串2：返回 **正数**（大于0）\n        \n    - 字符串1 < 字符串2：返回 **负数**（小于0）\n        \n- **注意**：不能用 `if(str1 == str2)`，因为数组名是地址，比较的是内存地址，必须用 `strcmp`。\n    \n\n#### 7. `strncmp` (String 'n' Compare)\n\n- **作用**：只比较前 `n` 个字符。\n    \n\n---\n\n### 五、 查找 (Search)\n\n#### 8. `strchr` (String Character)\n\n- **作用**：在字符串中**从左往右**查找某个**字符**第一次出现的位置。\n    \n- **返回值**：找到了返回指向该字符的**指针**，找不到返回 `NULL`。\n    \n\n#### 9. `strrchr` (String Reverse Character)\n\n- **作用**：在字符串中**从右往左**（或者叫找最后一次出现）查找某个**字符**。\n    \n- **返回值**：同上，找不到返回 `NULL`。\n    \n\n#### 10. `strstr` (String Substring)\n\n- **作用**：查找**子字符串**（一段连续字符）第一次出现的位置。\n    \n- **返回值**：找到了返回指向子串起始位置的指针，找不到返回 `NULL`。\n    \n\n---\n\n### 六、 切割与报错\n\n#### 11. `strtok` (String Tokenize)\n\n- **作用**：根据指定的**分隔符**，把字符串切成一段一段的（Token）。\n    \n- **注意**：\n    \n    - 它会**直接修改**原字符串（把分隔符变成 `\\0`）。\n        \n    - 第一次调用时传入原字符串，后面继续切分时，**第一个参数要传 `NULL`**。\n        \n\n#### 12. `strerror` (String Error)\n\n- **作用**：根据传入的错误码（通常是全局变量 `errno`），返回一个描述该错误的字符串（英文）。\n    \n- **用途**：调试时非常有用，可以告诉你为什么文件打不开。\n\n---\n```c\n#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char str1[50] = \"Hello\";\n    char str2[50] = \"World\";\n    char str3[50];\n\n    // 1. strlen\n    printf(\"str1 长度: %zu\\n\", strlen(str1)); // 5\n\n    // 2. strcpy / strncpy\n    strcpy(str3, str1);\n    printf(\"复制后 str3: %s\\n\", str3); // Hello\n\n    // 3. strcat\n    strcat(str3, str2);\n    printf(\"拼接后 str3: %s\\n\", str3); // HelloWorld\n\n    // 4. strcmp\n    if (strcmp(str1, str2) == 0) {\n        printf(\"相等\\n\");\n    } else {\n        printf(\"不相等\\n\");\n    }\n\n    // 5. strchr\n    char *p = strchr(str1, 'l'); // 找 'l'\n    if (p != NULL) {\n        printf(\"找到 'l'，位置之后的字符串是: %s\\n\", p); // llo\n    }\n\n    // 6. strstr\n    char *s = strstr(str3, \"World\"); // 找子串\n    if (s != NULL) {\n        printf(\"找到子串，位置之后的字符串是: %s\\n\", s); // World\n    }\n\n    // 7. strtok\n    char sentence[] = \"apple,banana,orange\";\n    char *token = strtok(sentence, \",\"); // 第一次传原字符串\n    while (token != NULL) {\n        printf(\"切分出的词: %s\\n\", token);\n        token = strtok(NULL, \",\");       // 之后传 NULL\n    }\n\n    return 0;\n}\n```\n---\n```c\n/* 去掉 fgets 留下的换行符 */\n    str[strcspn(str, \"\\r\\n\")] = '\\0';\n```"
  },
  {
    id: "二维数组",
    title: "二维数组",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-11-07",
    summary: "",
    cover: "media/notes/p1.png",
    content: "# 求二维数组除了两条对角线之外的所有元素之和\n```c\n#include <stdio.h>  \n  \nint main(void) {  \n  \n       int a[10][10];  \n       int m;  \n       int sum = 0;  \n       int aum = 0;  \n       int tum = 0;  \n       scanf(\"%d\",&m);  \n       // m*m行  \n       for(int i=0;i<m;i++) {  \n           for(int j=0;j<m;j++) {  \n               scanf(\"%d\",&a[i][j]);  \n           }  \n       }  \n       //所有的和  \n       for(int i=0;i<m;i++) {  \n           for(int j=0;j<m;j++) {  \n               sum += a[i][j];  \n           }  \n       }  \n       //当i==j时的和  \n       for(int i=0;i<m;i++) {  \n           for(int j=0;j<m;j++) {  \n               if(i==j) {  \n                   aum += a[i][j];  \n               }  \n           }  \n       }  \n       for(int i=0;i<m;i++) {  \n           for(int j=0;j<m;j++) {  \n               if(i+j==m-1) {  \n                   tum += a[i][j];  \n               }  \n           }  \n       }  \n       int eum = 0;  \n       eum = sum - tum - aum;  \n        if (m % 2 == 1) // 奇数阶中心元素被减了两次，加回一次  \n        eum += a[m / 2][m / 2];  \n       printf(\"%d\",eum);  \n    return 0;  \n   }\n```\n\n# 杨辉三角\n```c\n#include <stdio.h>  \n  \nint main(void) {  \n    int a[100][100]={0};  \n    int n;  \n    scanf(\"%d\",&n);  \n    for(int i=0;i<n+1;i++) {  \n        a[i][0]=1;  \n        a[i][i]=1;  \n        for(int j=1;j<i;j++) {  \n            a[i][j] = a[i-1][j-1] + a[i-1][j];//左上方加正上方  \n        }  \n    }  \n   for(int i=0;i<n+1;i++) {  \n       for(int j=0;j<=i;j++) {  \n           if (j==0) printf(\"%d\",a[i][j]);  \n           else printf(\"  %d\",a[i][j]);  \n       }  \n       printf(\"\\n\");  \n   }  \n    return 0;  \n   }\n```"
  },
  {
    id: "斐波那契数列",
    title: "斐波那契数列",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-11-07",
    summary: "",
    cover: "media/notes/p1.png",
    content: "```c\n#include <stdio.h>  \n#include <math.h>  \nint Fibonacci(int i) {  \n    if (i==1 || i==2)  \n        return 1;  \n    else  \n        return Fibonacci(i-1) + Fibonacci(i-2);  \n}  \nint main() {  \n    int n;  \n    scanf(\"%d\",&n);  \n    if (n<40) {  \n        printf(\"%d\",Fibonacci(n));  \n    }  \n}\n```"
  },
  {
    id: "将所有字符按照字典顺序排列",
    title: "将所有字符按照字典顺序排列",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-11-07",
    summary: "",
    cover: "media/notes/p1.png",
    content: "```c\n#include <stdio.h>  \n#include <string.h>  \n#include <ctype.h>  \nint main(void) {  \n    char str[100];  \n    char max;  \n    fgets(str, 100, stdin);  \n    int len = strlen(str);  \n  \n    if (len > 0 && str[len - 1] == '\\n'){  \n        str[len - 1] = '\\0';  \n        len--;  \n    }  \n  \n    for (int i = 0; i<len-1 ; i++) {  \n       for (int j = 0; j<len-1-i; j++) {  \n           if (str[j]>str[j+1]) {  \n               max = str[j];  \n               str[j] = str[j+1];  \n               str[j+1] = max;  \n           }  \n       }  \n    }  \n  \n  \n    printf(\"%s\", str);  \n  \n  \n    return 0;  \n}\n```"
  },
  {
    id: "练习",
    title: "练习",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-28",
    summary: "",
    pinned: true,
    content: "# 商品打折问题\n### 问题：小明到商店买圆珠笔，每只圆珠笔的价格是3元，但近期商店开展打折促销活动，如果购买圆珠笔的数量超过20支，则超过20只的部分价格下调为每支2元。\n\n请编写程序，输入购买圆珠笔的数量，输出小明需要支付的金额（单位：元）。\n```c\n#include <stdio.h>  \n#include <math.h>  \nint main() {  \n    int ball_point_pen_of_amount;//圆珠笔的数量  \n  \n    scanf(\"%d\",&ball_point_pen_of_amount);  \n    if (ball_point_pen_of_amount >= 20) {  \n        int out_of_range;//超出的数量  \n        out_of_range = ball_point_pen_of_amount - 20;  \n        int payment_amount;//支付金额  \n        payment_amount = (20*3)+(out_of_range*2);  \n        printf(\"%d\",payment_amount);  \n    }  \n    else {  \n        int payment_amount;  \n        payment_amount = ball_point_pen_of_amount*3;  \n        printf(\"%d\",payment_amount);  \n    }  \n    return 0;  \n}\n```\n\n# 阶乘和\n```c\n#include <stdio.h>  \n#include <math.h>  \nint main() {  \n    int n;  \n    long long sum=0;  \n    long long factorial=1;  \n    scanf(\"%d\",&n);  \n        for (int i=1; i<=n; i++)  \n        {  \n            factorial*=i;  \n            if (i%2==0) sum -= factorial;  \n            else sum += factorial;  \n  \n        }  \n         printf(\"%lld \",sum);  \n}\n```\n# 判断是否为平方数\n```c\n#include <stdio.h>  \n#include <math.h>  \nint main() {  \n    int digit_4;  \n    scanf(\"%d\",&digit_4);  \n    int a,b,c,d;  \n    a=(digit_4-(digit_4%100))/100;  \n    b=digit_4%100;  \n    c=(a+b)*(a+b);  \n    if(c==digit_4) {  \n        printf(\"1\");  \n    }  \n    else {  \n        printf(\"0\");  \n    }  \n  \n  \n}\n```\n\n# Description\n\n从键盘输入若干个字符（遇换行符结束），统计其中英文、数字、空格及其它字符的个数\n\n```c\n#include <stdio.h>  \n#include <math.h>  \n#include <string.h>  \n#include <ctype.h>  \nint main() {  \n    int c;  \n    // 定义四个计数器，并初始化为0  \n    int alpha = 0, digit = 0, space = 0, other = 0;  \n    // 逐个字符读取，直到文件结束(EOF)  \n    while ((c = getchar()) != EOF) {  \n        // 注意：OJ系统的测试数据末尾通常有一个回车(\\n)  \n        // 这个回车会被 isspace() 算作空格，所以我们要把它排除掉  \n        if (c == '\\n') {  \n            continue;  \n        }  \n        if (isalpha(c)) {  \n            alpha++;       // 是英文字母  \n        } else if (isdigit(c)) {  \n            digit++;       // 是数字  \n        } else if (isspace(c)) {  \n            space++;       // 是空格（这里不包括回车了）  \n        } else {  \n            other++;       // 其它字符  \n        }  \n    }  \n  \n    // 严格按照样例输出：英文,数字,空格,其它（用逗号隔开）  \n    printf(\"%d,%d,%d,%d\\n\", alpha, digit, space, other);  \n  \n    return 0;  \n}\n```\n# 求最长字符串\n```c\n#include <stdio.h>  \n#include <string.h>  \n#include <ctype.h>  \nint main(void) {  \n    char str[100][100];  \n    int n;  \n    scanf(\"%d\", &n);  \n    int max_idx = 0;  \n  \n    for (int i = 0; i <= n; i++) {  \n        fgets(str[i], 100, stdin);  \n    }  \n  \n    for (int i = 0; i <= n; i++){  \n        if (strlen(str[i]) > strlen(str[max_idx])){  \n            max_idx = i;  \n        }  \n    }  \n  \n    printf(\"%s\", str[max_idx]);  \n  \n  \n    return 0;  \n}\n```\n\n# 函数解一元二次方程\n```c\n#include <stdio.h>  \n#include <string.h>  \n#include <ctype.h>  \n#include <math.h>  \nvoid greater_than(double a, double b, double c) {  \n    if ((pow(b,2)-4*a*c)>0) {  \n        double x1,x2;  \n        x1=(-b+sqrt(pow(b,2)-4*a*c))/(2*a);  \n        x2=(-b-sqrt(pow(b,2)-4*a*c))/(2*a);  \n        printf(\"x1=%.3lf,x2=%.3lf\",x1,x2);  \n    }  \n}  \nvoid equal_to(double a, double b, double c) {  \n    if ((pow(b,2)-4*a*c)==0) {  \n        double x1,x2;  \n        x1=x2=-b/(2*a);  \n        printf(\"x1%.3lf,x2=%.3lf\",x1,x2);  \n    }  \n}  \nvoid less_than(double a, double b, double c) {  \n    if ((pow(b,2)-4*a*c)<0) {  \n        double y1,y2,t;  \n        t=pow(b,2)-4*a*c;  \n        y1=-b/(2*a);  \n        y2=sqrt(-t)/fabs(2*a);  \n        printf(\"x1=%.3lf+%.3lfi x2=%.3lf-%.3lfi\",y1,y2,y1,y2);  \n    }  \n}  \nint main(void) {  \n    double a,b,c;  \n    scanf(\"%lf%lf%lf\",&a,&b,&c);  \n    if ((pow(b,2)-4*a*c>0)){  \n        greater_than(a,b,c);  \n    }  \n    else if ((pow(b,2)-4*a*c)<0) {  \n        less_than(a,b,c);  \n    }  \n    else if ((pow(b,2)-4*a*c)==0) {  \n        equal_to(a,b,c);  \n    }  \n    return 0;  \n}\n```"
  },
  {
    id: "判断素数",
    title: "判断素数",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-28",
    summary: "",
    cover: "media/notes/p2.png",
    content: "# 代码\n```c\n#include <stdio.h>  \n#include <math.h>  \n  \nint main() {  \n    int prime_number;  \n    int count=0;  \n    int is_prime[100];  \n    for (prime_number = 100; prime_number < 200; prime_number++) {  \n        int flag = 1;//是素数  \n        for (int d = 2; d <= sqrt(prime_number); d++) {  \n            int c = prime_number % d;  \n            if (c == 0) {  \n                flag = 0;//不是素数  \n                break;  \n            }  \n        }  \n        if (flag == 1) {  \n            is_prime[count++] = prime_number;  \n        }  \n    }  \n    printf(\"%d\\n\", count);  \n    for (int i = 0; i < count; i++) {  \n        printf(\"%d \", is_prime[i]);  \n    }  \n}\n```\n# 思路拆解\n* ```c\n\tint prime_number;  \n\tint count=0;  \n    int is_prime[100]; \n  ```\n   1. `int prime_number`定义一个整形变量名为：素数\n   2. `int count=0`定义计数器初始量为0\n   3. `int is_prime[100]`定义一个名为“是素数”的数组\n* ```c\n  for (prime_number = 100; prime_number < 200; prime_number++) {  \n        int flag = 1;//是素数  \n        for (int d = 2; d <= sqrt(prime_number); d++) {  \n            int c = prime_number % d;  \n            if (c == 0) {  \n                flag = 0;//不是素数  \n                break;  \n            }  \n        }  \n        if (flag == 1) {  \n            is_prime[count++] = prime_number;  \n        }  \n    }  \n  ```\n  1. 这是判断是否为素数的循环主要部分\n  2. ```c\n     if (flag == 1) {  \n            is_prime[count++] = prime_number;  \n        } \n     ```\n     如果是素数（``flag == 1``）那么将素数（``prime_number``）写入is_prime的数组，然后``count++``进行一次计数。\n* 最后的输出环节\n  ```c\n    printf(\"%d\\n\", count);  \n    for (int i = 0; i < count; i++) {  \n        printf(\"%d \", is_prime[i]);  \n    } \n  ```\n  1. ``printf(\"%d\\n\", count);``输出次数\n  2. ```c\n     for (int i = 0; i < count; i++) {  \n        printf(\"%d \", is_prime[i]);  \n    } \n     ```\n     输出寄存在is_prime数组里面的每一位上的素数。\n\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "今年还有多少天",
    title: "今年还有多少天",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-27",
    summary: "",
    cover: "media/notes/p2.png",
    content: "```c\n#include <stdio.h>  \n#include <math.h>  \nint main() {  \n    int year, month, day;  \n    int day_of_month [13]={0,31,28,31,30,31,30,31,31,30,31,30,31};  \n    while (scanf(\"%d-%d-%d\", &year, &month, &day)!=EOF) {  \n        int sum_of_days = 0;  \n        if (year%4==0 && year%100!=0 || year%400==0) {  \n            day_of_month[2] = 29;  \n  \n            for (int i=0; i<month; i++) {  \n                sum_of_days += day_of_month[i];  \n            }  \n            sum_of_days += day;  \n            int yu_of_day = 366-sum_of_days;  \n            printf(\"%d\", yu_of_day);  \n        }  \n        else if (year%4!=0 && year%100==0 || year%400!=0) {  \n            for (int i=0; i<month; i++) {  \n                sum_of_days += day_of_month[i];  \n            }  \n            sum_of_days += day;  \n            int yu_of_day = 365-sum_of_days;  \n            printf(\"%d\", yu_of_day);  \n        }  \n    }  \n}\n```\n[给定一个日期，输出这个日期是该年的第几天。](给定一个日期，输出这个日期是该年的第几天。.md)\n\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "给定一个日期-输出这个日期是该年的第几天",
    title: "给定一个日期，输出这个日期是该年的第几天。",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-25",
    summary: "",
    cover: "media/notes/p3.png",
    content: "# 代码\n```c\n#include <stdio.h>\n#include <math.h>\nint main() {\n    int month,year,day;\n    int days_in_month[13]={0,31,28,31,30,31,30,31,31,30,31,30,31};\n    while(scanf(\"%d-%d-%d\",&year,&month,&day)!=EOF) {\n        int sum_days = 0;\n        if (year%4==0 && year%100!=0 || year%400==0){\n            days_in_month[2]=29;\n        }\n        else\n            ;\n        for (int i = 1; i < month; i++) {\n            sum_days += days_in_month[i];\n        }\n        sum_days += day;\n        printf(\"%d\",sum_days);\n    }\n    return 0;\n\n}\n```\n## 拆解\n### `int days_in_month[13]={0,31,28,31,30,31,30,31,31,30,31,30,31};`\n- 定义一个名为**days_in_month**的一维数组。\n### `while(scanf(\"%d-%d-%d\",&year,&month,&day)!=EOF)`\n- 判断输入。\n### 循环体\n```c\nint sum_days = 0;\n        if (year%4==0 && year%100!=0 || year%400==0){\n            days_in_month[2]=29;\n        }\n        else\n            ;\n        for (int i = 1; i < month; i++) {\n            sum_days += days_in_month[i];\n        }\n        sum_days += day;\n        printf(\"%d\",sum_days);\n```\n- `if (year%4==0 && year%100!=0 || year%400==0)`判断是否为润年\n\n- 加上当前月份之前的月份天数\n- ```c\n  for (int i = 1; i < month; i++) {\n            sum_days += days_in_month[i];\n        }\n  ```\n\n-  `sum_days += day;`加上当前月份的天数。\n\n[今年还有多少天](今年还有多少天.md)\n  ```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "一元二次方程求解",
    title: "一元二次方程求解",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-23",
    summary: "",
    cover: "media/notes/p3.png",
    content: ">题目：求一元二次方程ax2+bx+c=0的解。a,b,c为任意实数。\n\n# Input\n\n输入数据有一行，包括a b c的值\n$$ ax^2+bx+c=0$$\n\n# Output\n\n按以下格式输出方程的根x1和x2。x1和x2之间有一个空格。 $$x_1 \\quad x_2$$ （1）如果x1和x2为实根，则以x1>=x2输出。 （2）如果方程是共轭复根，$$x_1=m+ni\\quad x_2=m-ni$$ 其中n>0。 其中x1, x2, m,n均保留2位小数。\n\n# 代码\n```c\n#include <stdio.h>  \n#include <math.h>  \nint main(void) {  \n   double a,b,c;  \n    scanf(\"%lf%lf%lf\",&a,&b,&c);  \n    double x1,x2;  \n    if (a==0) {  \n        x1=-c/b;  \n        x2=-c/b;  \n        printf(\"%lf %lf\",x1,x2);  \n    }  \n    else if (a!=0) {  \n        double t;  \n        t=(pow(b,2)-4*a*c);  \n        if (t>=0) {  \n            x1=(-b+sqrt(t))/(2*a);  \n            x2=(-b-sqrt(t))/(2*a);  \n            if (x1>x2) {  \n                printf(\"%.2lf %.2lf\",x1,x2);  \n            }  \n            else  \n                printf(\"%.2lf %.2lf\",x2,x1);  \n  \n        }  \n        else if (t<0) {  \n            double m=0,n=0;  \n            m=-b/(2.0*a);  \n            n=sqrt(-t)/fabs(2.0*a);  \n            printf(\"%.2f+%.2fi %.2f-%.2fi\\n\",m,n,m,n);  \n        }  \n  \n    }  \n  \n    return 0;  \n}\n```\n## a=0  的特殊情况\n```c\nif (a==0) {  \n        x1=-c/b;  \n        x2=-c/b;  \n        printf(\"%lf %lf\",x1,x2);  \n    }  \n```\n## 当a！=0时\n```c\nelse if (a!=0) {  \n        double t;  \n        t=(pow(b,2)-4*a*c);  \n        if (t>=0) {  \n            x1=(-b+sqrt(t))/(2*a);  \n            x2=(-b-sqrt(t))/(2*a);  \n            if (x1>x2) {  \n                printf(\"%.2lf %.2lf\",x1,x2);  \n            }  \n            else  \n                printf(\"%.2lf %.2lf\",x2,x1);  \n  \n        }  \n        else if (t<0) {  \n            double m=0,n=0;  \n            m=-b/(2.0*a);  \n            n=sqrt(-t)/fabs(2.0*a);  \n            printf(\"%.2f+%.2fi %.2f-%.2fi\\n\",m,n,m,n);  \n        }  \n  \n    }  \n```\n- 代码`double t ; t=(pow(b,2)-4*a*c)` 是数学求根公式$$\\sqrt {b^2 - 4ac}$$ \n- 当代码中 t>0 则方程有实数根\n\t- 代码\n```c\n\t\tif (t>=0) {  \n            x1=(-b+sqrt(t))/(2*a);  \n            x2=(-b-sqrt(t))/(2*a);  \n            if (x1>x2) {  \n                printf(\"%.2lf %.2lf\",x1,x2);  \n            }  \n            else  \n                printf(\"%.2lf %.2lf\",x2,x1); \n```\n- 当代码 t<0 时方程无实数根，有共轭复数根\n\t- 代码\n```c\nelse if (t<0) {  \n            double m=0,n=0;  \n            m=-b/(2.0*a);  \n            n=sqrt(-t)/fabs(2.0*a);  \n            printf(\"%.2f+%.2fi %.2f-%.2fi\\n\",m,n,m,n);  \n        }  \n```"
  },
  {
    id: "冒泡排顺序",
    title: "冒泡排序",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-22",
    summary: "",
    cover: "media/notes/p5.jpg",
    content: "# 一：思路\n>两两比较相邻元素，如果前面的比后面大就交换。一轮下来最大的元素被放到最后\n# 二：示例\n```c\n#include <stdio.h>  \n#include <math.h>  \n  \nint main(void) {  \n  \n    int max;  \n    int a[10];  \n    for (int i=0;i<10;i++) {  \n        scanf(\"%d\",&a[i]);  \n    }  \n  \n    max=a[0];  \n    for (int t=0; t<10-1; t++) {  \n        for (int j=0;j<10-1;j++) {  \n             if (a[j]>a[j+1]) {  \n                 max=a[j];  \n                 a[j]=a[j+1];  \n                 a[j+1]=max;  \n            }  \n        }  \n    }  \n    for (int i=0;i<10;i++) {  \n        printf(\"%d\\n\",a[i]);  \n    }  \n  \nreturn 0;  \n  \n}\n```\n# 三：排序主体代码\n```c\nmax=a[0];  \n    for (int t=0; t<10-1; t++) {   \n        for (int j=0;j<10-1;j++) {  \n             if (a[j]>a[j+1]) {  \n                 max=a[j];  \n                 a[j]=a[j+1];  \n                 a[j+1]=max;  \n            }  \n        }  \n    }  \n```\n## 四：拆解\n```c\nfor (int j=0;j<10-1;j++) {  \n             if (a[j]>a[j+1]) {  \n                 max=a[j];  \n                 a[j]=a[j+1];  \n                 a[j+1]=max;  \n            }  \n        } \n```\n- 将后一个和前一个作比较\n- 如果后一个比前一个小\n- 则将前一个视为最大值`max=a[j]`然后把小的前移` a[j]=a[j+1]`把大的后移`a[j+1]=max`\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "水仙花数",
    title: "求水仙花数",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-22",
    summary: "",
    cover: "media/notes/p4.jpg",
    content: "# 水仙花数解释\n所谓\"水仙花数\"是指一个**三位数**，其**各位数字立方和等于该数 本身**。例如：153是一个\"水仙花数\"，因为153=1的三次方＋5的三次方＋3的三次方\n# 案例代码\n```c\n#include <stdio.h>  \n#include <math.h>  \nint sx(int a) {  \n    int x ;  \n    int y ;  \n    int z ;  \n    x=a%10;  \n    y=(a/10)%10;  \n    z=(a/100)%10;  \n    int sum;  \n    sum = pow(x,3)+pow(y,3)+pow(z,3);  \n    return sum;  \n}  \n  \nint main(void) {  \n  \n    int t;  \n    scanf(\"%d\",&t);  \n    if (sx(t)==t) {  \n        printf(\"%d\\n\",sx(t));  \n    }  \n    else if (sx(t)!= t) {  \n        printf(\"no\");  \n    }  \n  \n    return 0;  \n  \n}\n```\n\n# 思路\n## 一：先定义一个求解函数\n```c\nint sx(int a) {  \n    int x ;  \n    int y ;  \n    int z ;  \n    x=a%10;  \n    y=(a/10)%10;  \n    z=(a/100)%10;  \n    int sum;  \n    sum = pow(x,3)+pow(y,3)+pow(z,3);  \n    return sum;  \n}  \n```\n$$\n其中\nx=a%10\n（求个位数字）\ny=(a/10)%10\n（求十位数字）\nz=(a/100)%10\n（求百位数字）\n以此类推\n$$\n## 二：调用进行判断\n```c\n\tif (sx(t)==t) {  \n        printf(\"%d\\n\",sx(t));  \n    }  \n    else if (sx(t)!= t) {  \n        printf(\"no\");  \n    }  \n```\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "去掉末尾的空格",
    title: "去掉末尾空格",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-08",
    summary: "",
    cover: "media/notes/p4.jpg",
    content: "### 方法一：在循环内判断是否为最后一个字符（推荐，改动最小）\n\n在打印前判断下一个字符是不是结束符 `\\0`。如果是最后一个字符，只打印字符；否则打印字符加空格。\n\n```c\nfor (int i = 0; str[i] != '\\0'; i++) {\n    if (str[i + 1] == '\\0') {\n        printf(\"%c\", str[i]);       // 最后一个字符，不加空格\n    } else {\n        printf(\"%c \", str[i]);      // 不是最后一个，加空格\n    }\n}\n```\n\n或者写成一行（利用三元运算符）：\n\n```c\nfor (int i = 0; str[i] != '\\0'; i++) {\n    printf(\"%c%s\", str[i], (str[i + 1] != '\\0') ? \" \" : \"\");\n}\n```\n\n### 方法二：先打印第一个字符，从第二个字符开始加空格\n\n如果字符串非空，先单独打印第一个字符。然后循环从 `i = 1` 开始，每次打印 `\" %c\"`（空格在前）。这样最后一个字符自然不会有尾随空格。\n\n```c\nif (str[0] != '\\0') {\n    printf(\"%c\", str[0]); // 单独处理第一个字符\n    for (int i = 1; str[i] != '\\0'; i++) {\n        printf(\" %c\", str[i]); // 后续字符前面加空格\n    }\n}\n```\n\n### 方法三：在循环内控制空格打印\n\n判断当前索引 `i` 是否大于 0，如果是，则在打印字符前先打印一个空格。\n\n```c\nfor (int i = 0; str[i] != '\\0'; i++) {\n    if (i > 0) {\n        printf(\" \");\n    }\n    printf(\"%c\", str[i]);\n}\n```\n\n最常用的是**方法一**，因为它直接遍历原本的字符串，逻辑很清晰（如果是最后一个字符就不加空格）。**方法二**在处理一些严格的竞赛题或者格式化输出\n\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "使用-c-语言实现的-输入某一时刻-输出下一秒",
    title: "输入某一时刻，输出下一秒",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-10-08",
    summary: "使用 C 语言实现的“输入某一时刻，输出下一秒”",
    cover: "media/notes/p3.png",
    content: "### 思路（AI仅供参考）\n\n- 定义时间结构体，包含 `hour`、`minute`、`second`。\n    \n- 读取输入的时间（如 `12:34:56`）。\n    \n- 秒数加 1，然后依次处理进位：\n    \n    - 秒满 60 → 秒归 0，分钟加 1\n        \n    - 分钟满 60 → 分钟归 0，小时加 1\n        \n    - 小时满 24 → 小时归 0（进入下一天）\n        \n- 按 `HH:MM:SS` 格式输出，不足两位补前导 0。\n\n```c\n#include <stdio.h>\n\n// 定义时间结构体\nstruct Time {\n    int hour;\n    int minute;\n    int second;\n};\n\nint main() {\n    struct Time t;\n\n    // 输入格式为 HH:MM:SS，例如 12:34:56\n    scanf(\"%d:%d:%d\", &t.hour, &t.minute, &t.second);\n\n    // 秒数加 1\n    t.second++;\n\n    // 处理进位\n    if (t.second == 60) {\n        t.second = 0;\n        t.minute++;\n        if (t.minute == 60) {\n            t.minute = 0;\n            t.hour++;\n            if (t.hour == 24) {\n                t.hour = 0;\n            }\n        }\n    }\n\n    // 输出下一秒的时间，不足两位补 0\n    printf(\"%02d:%02d:%02d\\n\", t.hour, t.minute, t.second);\n\n    return 0;\n}\n```\n### 输入输出示例\n\n**输入：**\n\n```\ntext\n\n12:34:56\n```\n\n**输出：**\n\n```\ntext\n\n12:34:57\n```\n\n**输入：**\n\n```\ntext\n\n23:59:59\n```\n\n**输出：**\n\n```\ntext\n\n00:00:00\n```\n\n### 说明\n\n- 如果题目要求输入用空格分隔（如 `12 34 56`），只需把 `scanf` 改为：\n    \n```c\n    scanf(\"%d %d %d\", &t.hour, &t.minute, &t.second);\n```\n    \n- 如果输出不需要前导 0，可将 `%02d` 改为 `%d`。\n    \n- 该程序默认采用 24 小时制。\n\n### 简写为以下代码依然可以运行（仅供参考）\n```c\n#include <stdio.h>\nint main() {\n    int hour;\n    int minute;\n    int second;\n  scanf(\"%d:%d:%d\", &hour, &minute, &second);\n\n    second++;\n    if (second>=60) {\n        second=0;\n        minute++;\n    }\n     if (minute>=60) {\n         minute=0;\n         hour++;\n     }\n      if (hour>=24) {\n         hour=0;\n      }\n\nprintf(\"%d:%d:%d\", hour, minute, second);\n}\n```"
  },
  {
    id: "aesw",
    title: "AI实现AE自动动输入法切换",
    category: "AE插件",
    tags: ["AI"],
    date: "2026-09-30",
    summary: "",
    cover: "media/notes/p2.png",
    content: "**以下皆为AI写入仅做参考**\n\n# AE 输入法助手\n\n  \n\n在 After Effects 里按上下文自动切换输入法的中英文状态，不用再手动按 Shift。\n\n  \n\n- **搜索效果 / 素材时 → 自动英文**（这是全自动的，不需要任何设置）\n\n- **输入文字时 → 自动中文**（第一次花 3 秒「教」它一次，之后全自动）\n\n  \n\n配套一个常驻托盘的切换引擎，和一个可以停靠在 AE 里的控制面板。\n\n  \n\n---\n\n  \n\n## 1. 安装\n\n  \n\n发布出去只有一个文件：\n\n  \n\n```\n\ndist\\AE输入法助手-安装程序.exe      （约 66 MB，自包含，对方不需要装 .NET）\n\n```\n\n  \n\n**操作：**\n\n  \n\n1. 双击这个 exe\n\n2. 点「安装并启动」（不想装可以点「仅这次运行，不安装」）\n\n3. 完全退出 After Effects 再重新打开\n\n4. 在 AE 里打开：**窗口 → 扩展 → AE 输入法助手**，把面板拖到右侧面板组停靠\n\n  \n\n安装程序会做四件事，**全程不需要管理员权限**（只写 HKCU 和当前用户的 AppData）：\n\n  \n\n| # | 动作 | 位置 |\n\n| --- | --- | --- |\n\n| 1 | 把程序复制到当前用户目录 | `%LOCALAPPDATA%\\Programs\\AesImeSwitch` |\n\n| 2 | 把控制面板装进 After Effects | `%APPDATA%\\Adobe\\CEP\\extensions\\com.aesrtools.imeswitch` |\n\n| 3 | 打开 CEP 调试模式（未签名扩展必需） | `HKCU\\SOFTWARE\\Adobe\\CSXS.9~24` |\n\n| 4 | 写开机自启项与快捷方式 | HKCU Run + 开始菜单 |\n\n  \n\n支持静默安装（批量部署用）：\n\n  \n\n```powershell\n\n.\\AE输入法助手-安装程序.exe --install --silent\n\n```\n\n  \n\n### 自己重新打包\n\n  \n\n```powershell\n\npowershell -ExecutionPolicy Bypass -File install\\install.ps1            # 只打包\n\npowershell -ExecutionPolicy Bypass -File install\\install.ps1 -Install   # 打包并在本机装一份\n\n```\n\n  \n\n产物固定是 `dist\\AE输入法助手-安装程序.exe`。AE 内嵌面板的 4 个文件是**编进 exe 里的资源**，\n\n不会出现「exe 和配套文件夹走散」的问题。\n\n  \n\n---\n\n  \n\n## 2. 首次使用：花 3 秒教它一次\n\n  \n\n**搜索框是完全自动的**，不用管。需要教的只有「文字输入」这一种场景：\n\n  \n\n1. 在 AE 里把鼠标点进**合成面板**（或者任何你要打中文的地方）\n\n2. 按一次 **`Ctrl+Shift+C`**（把当前控件记为「中文」）\n\n3. 完成。以后每次焦点回到这个面板，输入法都会自动切成中文。\n\n  \n\n反过来，如果某个地方你想要英文，点进去按 **`Ctrl+Shift+E`**（记为英文）。\n\n  \n\n> 记忆规则会同时保存**绝对坐标**和**相对前台窗口的归一化坐标**，\n\n> 命中任意一套即可。所以你拖动 AE 窗口、改分辨率、换显示器之后不用重新教\n\n> （已实测：把绝对坐标人为破坏掉，规则仍能靠归一化坐标命中）。\n\n> 只有在 AE 内部大幅重排面板布局时才需要再教一次。\n\n  \n\n> 为什么要教一次？\n\n> AE 在**文字编辑状态下不会创建任何可供外部识别的原生控件**（它用自绘文本引擎，\n\n> 连系统插入符都没有）。所以「正在输入文字」这件事对外部程序是不可见的，\n\n> 只能靠一次性的位置记忆来锁定。搜索框则不同 —— 它们是货真价实的原生\n\n> `Edit` 窗口，可以被精确识别，所以完全自动。（这个结论是在你的 AE 2025 上\n\n> 实测得出的，不是推测。）\n\n  \n\n### 更直观的做法：框选区域\n\n  \n\n面板里点 **「标记「中文输入区」…」**，屏幕会变暗，拖拽框选出合成面板那块区域，\n\n然后选择：\n\n  \n\n- **切到**：中文 / 英文\n\n- **触发**：双击区域内时 / 单击区域内时\n\n  \n\n推荐给合成面板选 **「双击触发」**：AE 里双击文字图层就是进入文字编辑，\n\n用双击当开关既能切中文，又不会影响你在合成面板按 `V` / `H` / `Z` 这些单键工具快捷键。\n\n  \n\n---\n\n  \n\n## 3. 热键\n\n  \n\n| 热键 | 作用 |\n\n| --- | --- |\n\n| `Ctrl+Shift+1` | 强制切英文 |\n\n| `Ctrl+Shift+2` | 强制切中文 |\n\n| `Ctrl+Shift+E` | 把当前控件记为「英文」 |\n\n| `Ctrl+Shift+C` | 把当前控件记为「中文」 |\n\n| `Ctrl+Shift+0` | 暂停 / 恢复自动切换 |\n\n  \n\n> 默认值刻意避开了 `Ctrl+Alt+字母/数字` —— 实测在你这台机器上这一整片组合\n\n> 已经被别的程序（输入法或截图工具）抢占了，注册会返回错误 1409。\n\n> 热键被占用时程序会自动降级到备用组合并把实际生效的值写回配置，\n\n> 界面上显示的热键永远是真的能按的那一个。\n\n>\n\n> 想改热键就编辑 `%APPDATA%\\AesImeSwitch\\config.json` 里的 `hotkeys` 段，\n\n> 然后重启程序。格式如 `\"Ctrl+Shift+F1\"`。\n\n  \n\n---\n\n  \n\n## 4. 工作原理\n\n  \n\n```\n\n         ┌──────────────────────────┐\n\n         │  焦点变了（每 120ms 探测） │\n\n         └────────────┬─────────────┘\n\n                      ▼\n\n   ┌──────────────────────────────────────────┐\n\n   │ 判定优先级                                │\n\n   │  1. 用户一键记忆的控件规则                 │\n\n   │  2. 焦点是原生 Edit 控件 → 英文（搜索框）   │\n\n   │  3. 用户框选的区域规则（单击 / 双击）       │\n\n   │  4. 宿主内默认策略（默认英文）              │\n\n   └──────────────────┬───────────────────────┘\n\n                      ▼\n\n   ┌──────────────────────────────────────────┐\n\n   │ 写输入法状态                              │\n\n   │  ① IME 影子窗口 WM_IME_CONTROL            │\n\n   │  ② AttachThreadInput + ImmSetConversionStatus │\n\n   │  每次写完都回读校验，失败自动换下一种       │\n\n   └──────────────────────────────────────────┘\n\n```\n\n  \n\n几个实现上的关键点：\n\n  \n\n- **焦点来源**：AE 的界面（DroverLord / Qt）几乎不暴露 UI Automation 信息 ——\n\n  实测 `AutomationElement.FocusedElement` 在 AE 里只能看到 4 个节点。\n\n  所以改用 `GetGUIThreadInfo` 拿 `hwndFocus`，再看窗口类名。\n\n- **搜索框识别**：实测 AE 的项目 / 时间轴 / 效果和预设三个搜索框都是\n\n  `class = \"Edit\"` 的原生窗口，父级为 `OS_EditTextContainer`。识别它们\n\n  既不依赖坐标也不依赖文字，窗口移动、面板重排都不影响。\n\n- **中英切换**：你的机器上只装了一个键盘布局（`0x08040804`，中文(简体)-美式键盘），\n\n  所以中英切换本质上是输入法的**转换模式**（`IME_CMODE_NATIVE` ↔\n\n  `IME_CMODE_ALPHANUMERIC`），不是切键盘布局。百度输入法和微软拼音都实测可用。\n\n- **DPI 感知**：程序声明了 PerMonitorV2。这很关键 —— 你的屏幕是 150% 缩放，\n\n  非 DPI 感知的进程拿到的 `GetWindowRect` 会被系统虚拟化，而低级鼠标钩子\n\n  给的坐标永远是物理像素，两者混用会让区域标记整体错位 40%。\n\n  \n\n---\n\n  \n\n## 5. 设置项\n\n  \n\n托盘图标右键 → **设置…**，或在面板里点 **打开设置**。\n\n  \n\n| 设置 | 说明 |\n\n| --- | --- |\n\n| 宿主进程 | 默认 `AfterFX`。填 `AfterFX,PremierePro` 就能同时管 Pr |\n\n| 默认策略 | 宿主内没命中任何规则时怎么办。默认「切到英文」—— 保护 AE 大量的单键快捷键 |\n\n| 焦点在搜索框时自动切英文 | 核心功能，别关 |\n\n| 开机自动启动 | 写 HKCU 的 Run 项，不需要管理员权限 |\n\n| 切换时显示托盘气泡提示 | 调试用，平时建议关掉 |\n\n| 切换规则列表 | 可以删除误记的规则 |\n\n  \n\n托盘图标颜色就是当前状态：**绿 = 英文**、**橙 = 中文**、**灰 = 暂停**。\n\n  \n\n---\n\n  \n\n## 6. 常见问题\n\n  \n\n**面板没出现在「窗口 → 扩展」里**\n\n完全退出 AE（任务管理器确认 `AfterFX.exe` 已结束）再打开。还不行的检查\n\n`%APPDATA%\\Adobe\\CEP\\extensions\\com.aesrtools.imeswitch\\CSXS\\manifest.xml`\n\n是否存在，以及注册表 `HKCU\\SOFTWARE\\Adobe\\CSXS.9\\PlayerDebugMode` 是不是 `1`。\n\n  \n\n**面板显示「未运行」**\n\n托盘程序没启动。双击 `dist\\AesImeSwitch\\AesImeSwitch.exe` 即可，\n\n它只会在托盘里出现一个图标。\n\n  \n\n**切了但没生效**\n\n看 `%APPDATA%\\AesImeSwitch\\aesime.log`，里面会写明每次切换走的是哪条策略、\n\n成功还是失败、失败原因。设置窗口底部的「当前现场」也会显示当前焦点窗口的类名。\n\n日志超过 1 MB 会自动切成 `aesime.log.1`（只保留一份备份，最多占 2 MB），\n\n这是个常驻程序，不会让它无限增长。\n\n  \n\n**在合成面板按 V 之类的工具键变成了打字**\n\n说明这个区域的规则是「单击触发 → 中文」。改成「双击触发」，或者按\n\n`Ctrl+Shift+1` 手动切回英文。\n\n  \n\n**想换成别的 Adobe 软件**\n\n设置里把「宿主进程」改成 `PremierePro` / `Illustrator` 等即可。\n\n不过「搜索框 = Edit 控件」这条规则是在 AE 上验证过的，别的软件可能需要\n\n自己按一次 `Ctrl+Shift+E` / `Ctrl+Shift+C` 教一下。\n\n  \n\n---\n\n  \n\n## 7. 卸载\n\n  \n\n三种方式，效果完全一样，都会清除程序、AE 面板、开机自启项、快捷方式、\n\n「应用和功能」里的条目、以及切换规则和日志：\n\n  \n\n| 方式 | 操作 |\n\n| --- | --- |\n\n| 开始菜单 | 开始菜单 → **AE 输入法助手** → **卸载 AE 输入法助手** |\n\n| 系统设置 | 设置 → 应用 → 已安装的应用 → 搜「AE 输入法助手」→ 卸载 |\n\n| 命令行 | `\"%LOCALAPPDATA%\\Programs\\AesImeSwitch\\AesImeSwitch.exe\" --uninstall` |\n\n  \n\n静默卸载加 `--silent`。\n\n  \n\n也可以直接跑仓库里的脚本（会优先调用程序自带的卸载逻辑，失败才退化成手工清理）：\n\n  \n\n```powershell\n\npowershell -ExecutionPolicy Bypass -File install\\uninstall.ps1\n\n```\n\n  \n\n> 卸载程序会先把自己复制到 `%TEMP%` 再接手清理 —— 正在运行的 exe 无法删除自己所在的目录。\n\n> 清理完那个 66MB 的临时副本会自己删掉（带重试的批处理，因为 .NET 进程退出和文件锁释放\n\n> 需要一点时间，单次 `del` 经常来不及）。\n\n>\n\n> `PlayerDebugMode` 不会被改回去 —— 你可能还有别的未签名扩展在用它。\n\n  \n\n---\n\n  \n\n## 8. 目录结构\n\n  \n\n```\n\nAES_Rtools/\n\n├─ src/\n\n│  ├─ AesImeSwitch.Core/          核心库（无 UI）\n\n│  │  ├─ Native/                  Win32 / IMM32 / DPI / 热键 P/Invoke\n\n│  │  ├─ Ime/                     输入法状态读写（带回读校验与策略降级）\n\n│  │  ├─ Detect/                  焦点探测、窗口树、UIA 导出、输入模拟\n\n│  │  └─ Hooks/                   全局键鼠钩子\n\n│  ├─ AesImeSwitch.App/           托盘程序 + 安装/卸载（WinForms）\n\n│  │  ├─ SwitchEngine.cs          判定引擎\n\n│  │  ├─ AppConfig.cs             配置与规则模型\n\n│  │  ├─ AppRuntime.cs            开机自启 / 命令文件 / 命令行参数\n\n│  │  ├─ Installer/               安装布局、CEP 资源内嵌、安装与卸载动作\n\n│  │  └─ UI/                      安装向导、设置窗口、区域框选、热键宿主\n\n│  └─ AesImeSwitch.Probe/         诊断命令行工具\n\n├─ cep/com.aesrtools.imeswitch/   AE 内嵌面板（打包时会被编进 exe）\n\n├─ install/\n\n│  ├─ install.ps1                 打包脚本\n\n│  └─ uninstall.ps1               命令行卸载\n\n├─ tools/                         探测脚本与验证截图\n\n├─ build/single/                  打包中间产物\n\n└─ dist/AE输入法助手-安装程序.exe   发布的文件\n\n```\n\n  \n\n### 诊断工具\n\n  \n\n编译后 `src\\AesImeSwitch.Probe\\bin\\Release\\net10.0-windows\\aesime-probe.exe`\n\n是个很有用的排查工具：\n\n  \n\n```\n\naesime-probe env                显示 DPI 感知级别、屏幕尺寸\n\naesime-probe ime                打印前台窗口的输入法现场\n\naesime-probe ime-set en|zh      强制切换（不经过引擎）\n\naesime-probe hwnds --proc AfterFX   打印 AE 的原生窗口树\n\naesime-probe gtinfo             显示当前焦点窗口与类名链\n\naesime-probe hit [x y]          命中测试：某坐标下最深的是哪个 HWND\n\naesime-probe focus [秒]         实时监听焦点变化\n\n```\n\n  \n\n排查「为什么没切换」时的标准流程：\n\n`gtinfo` 看焦点窗口类名 → 对照设置窗口底部的现场信息 → 看 `aesime.log`。\n\n# 下载链接\n\n通过网盘分享的文件：AES_Rtools\n链接: https://pan.baidu.com/s/1cJUJDxatvsWy940KyT3gdw?pwd=p9bm 提取码: p9bm"
  },
  {
    id: "如何输出字符串位数",
    title: "如何输出字符串位数",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-09-28",
    summary: "如何输出字符串位数",
    cover: "media/notes/p3.png",
    content: "案例代码\n![Pasted image 20260922161730](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922161730.png)这段代码中  ![Pasted image 20260922162223](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922162223.png)这里是通过 “char”去定义字符数组，str代指字符，str[]代指存放字符的大小，图片里![Pasted image 20260922162448](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922162448.png)指最多储存99个字符。\n\n![Pasted image 20260922162534](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922162534.png)\nscanf是从键盘读取信息   `%s` 是 C 语言中用于处理**字符串**的占位符。\n这段代码意思是：从键盘读取一串字符存入str中\n\n![Pasted image 20260922163129](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922163129.png)\n这里的%d最好用%zu去写，strlen它是 **String Length**（字符串长度）的缩写。它是 C 语言标准库提供的一个**函数**。使用时，需要在代码最上面加上 `#include <string.h>`去调用。它返回的是一个整数（`size_t` 类型），表示字符串中**字符的个数**。![Pasted image 20260922163451](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922163451.png)它是**计算字符串 `str` 的实际长度**。这里 的`str` 是作为参数传给 `strlen` 函数，告诉它：“帮我算算这个字符串有多长”。\n\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "实现倒序输出-for循环",
    title: "实现倒序输出（for循环）",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-09-28",
    summary: "",
    cover: "media/notes/p4.jpg",
    content: "案例代码\n![Pasted image 20260922170957](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922170957.png)\n其中\n![Pasted image 20260922171616](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922171616.png)\n它的含义解读为用`int`去定义`len = strlen(str)`\n既：\n# **`int len`**：\n- 声明了一个名为 `len`（length 的缩写）的整型变量，用来准备存放接下来算出的长度。\n\n# **`strlen(str)`**：\n- 调用 `strlen` 函数，计算字符串 `str` 的实际字符个数（不含末尾的 `\\0`）\n- 如果要使用`strlen`则需要写`<string.h>` 头文件\n\n那么接下来的\n![Pasted image 20260922172233](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922172233.png)\n则是实现倒序输出的主要函数内容for循环\n# 逐部分拆解\n\n- **`for (int i = len - 1; i >= 0; i--)`**：这是倒序遍历的核心。\n    \n\t- **`int i = len - 1`**：**初始化**。`len` 是 `strlen(str)` 算出的字符串长度。因为 C 语言数组下标从 `0` 开始，所以最后一个字符的下标是 `长度 - 1`。`i` 从这里开始，意味着从字符串的**最后一个字符**出发。\n        \n    - **`i >= 0`**：**循环条件**。只要 `i` 大于等于 0，循环就继续。当 `i` 变成 -1 时，说明已经过了第一个字符，循环立刻停止。\n        \n    - **`i--`**：**迭代**。每次循环后 `i` 减 1，实现从后往前倒退。\n    \n- **`printf(format: \"%c\", str[i]);`**：\n    \n    - 这就是[[如何实现把每一位上的数独立输出出来（for循环）既 C 语言中手动遍历字符串的经典写法]]的字符打印。只不过这里的 `i` 是从大变小，所以 `str[i]` 取出的字符依次是最后一个、倒数第二个……直到第一个。\n\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "特殊换行代码",
    title: "特殊换行代码",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-09-28",
    summary: "",
    cover: "media/notes/p5.jpg",
    content: "![](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/PixPin_2026-09-23_23-27-17.png)\n\n这个要写在[[如何实现把每一位上的数独立输出出来（for循环）既 C 语言中手动遍历字符串的经典写法]]的for循环体外int main{}函数体内\n\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "如何实现把每一位上的数独立输出出来-for循环-既-c-语言中手动遍历字符串的经典写法",
    title: "C 语言中手动遍历字符串的经典写法",
    category: "c语言学习",
    tags: ["C语言"],
    date: "2026-09-28",
    summary: "如何实现把每一位上的数独立输出出来（for循环）",
    cover: "media/notes/p2.png",
    content: "**==*修正案例*==**\n![](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/20261008132137097.png)\n\n~~案例代码~~\n\n其中\n![Pasted image 20260922164209](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922164209.png)\n是主要函数体\n其中 `int i = 0;`意义为：声明一个整数变量 `i`，作为字符串数组的**下标（索引）**。初始化为 `0`，表示从字符串的第一个字符开始访问（C语言数组下标从 0 开始）。\n\n![Pasted image 20260922164528](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922164528.png) 是for循环条件既：**只要当前字符不是结束符（‘\\0’），就继续循环；一旦遇到 `\\0`，循环立刻停止。** 这样就保证了下标 `i` 永远不会越界读取后面的垃圾数据。而`str[i]` 表示当前下标 `i` 对应的那个字符。`'\\0'` 是 C 语言的**字符串结束符**（ASCII码为 0）。在 C 语言中，任何字符串的末尾都会被系统自动加上一个 `\\0`，用来标记“字符串到这里就结束了”。\n\n![Pasted image 20260922164728](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922164728.png)做迭代更新既：每次循环体执行完后，`i` 加 1。这样下一次循环时，`str[i]` 就会去访问下一个字符。\n### ⚠️ 极重要的安全提醒：\n\n这个循环能安全结束的前提是：**`str` 数组中必须含有 `\\0`**。\n\n- 如果你用的是 `scanf(\"%s\", str)`，它是安全的，因为它会自动在末尾补 `\\0`。\n    \n- 但如果你手动定义了一个数组并且填满了 50 个字符（没有留空位），或者直接用指针指向了一块没有结束符的内存，`str[i] != '\\0'` 就会永远成立，导致 `i` 无限增加，**造成数组越界（段错误 / Segmentation Fault）**。这也是为什么 C 语言字符串操作很容易崩溃的原因。\n\n### 💡 常见应用场景：\n\n我们很少写这种循环只是为了数数，通常是为了**处理字符串里的每一个字符**，例如：\n\n1. **转大写**：`str[i] = toupper(str[i]);`\n    \n2. **统计某个字母出现次数**：`if (str[i] == 'a') count++;`\n    \n3. **字符串拷贝**：`dest[i] = src[i];`（在循环外最后补一个 `dest[i] = '\\0';`）\n\n![Pasted image 20260922165116](https://myblog-1329557458.cos.ap-hongkong.myqcloud.com/imagees/Pasted%20image%2020260922165116.png)\n这段代码必须写在for{}循环里面否则i的定义会失效\n###  `format: \"%c \"` （核心格式控制）\n\n- **`format:`**：这是编辑器（IDE）的提示，告诉你第一个参数是“格式化字符串”。\n    \n- **`%c`**：这是**字符（Character）的占位符**。它告诉 `printf`：“我这里要放一个单独的字符”。（对比之前的 `%s`，`%s` 是用来放整个字符串的）。\n###  `str[i]` （填充的数据）\n\n这是对应 `%c` 的实际参数。`str` 是字符串数组，`i` 是当前循环的下标，`str[i]` 就是当前正在处理的这个字符。`printf` 会把 `str[i]` 的值填到 `%c` 的位置。\n\n### ⚠️ 易错点与注意事项：\n\n1. **`%c` 和 `%s` 绝对不能混用**：\n    \n    - 用 `printf(\"%c\", str)` 会报错或打印出乱码，因为 `%c` 期待一个单字符，而你给了它一个地址。\n        \n    - 用 `printf(\"%s\", str[i])` 会导致程序崩溃/输出错误值，因为 `%s` 期待一个地址（字符串），而你给了它一个字符（ASCII码值，会被当成非法内存地址访问）。\n        \n2. **中文字符问题**：`%c` 通常用于打印 ASCII 字符（英文、数字、标点）。如果 `str` 里有中文，`%c` 打印出来可能会是乱码，因为一个中文字符通常占 2 到 3 个字节（UTF-8 下占 3 字节），而 `%c` 每次只读一个字节。\n\n# 知识串联\n- `for (int i = 0; str[i] != '\\0'; i++)` 逐个遍历。\n    \n- `printf(\"%c \", str[i])` 逐个打印。\n[[特殊换行代码]]\n[[去掉末尾的空格]]\n\n```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
  {
    id: "c语言练习总结",
    title: "c语言练习总结",
    category: "c语言学习",
    tags: [],
    date: "2026-09-28",
    summary: "c语言练习总结",
    pinned: true,
    cover: "media/notes/p1.png",
    content: "```dataview\nLIST\nFROM #C语言\nSORT date DESC\n```"
  },
];
