---
date: 2026-12-03
draft: true
---
# C 语言动态内存

## 1. 为什么需要动态内存

C 程序的内存大致分三块：

|区域|存放|生命周期|大小|
|---|---|---|---|
|栈 stack|局部变量、函数参数|函数返回即销毁|小（通常 1~8 MB），编译期确定|
|静态区 data/bss|全局变量、`static` 变量、字符串字面量|整个程序|编译期确定|
|堆 heap|`malloc` 等分配的内存|手动 `free` 才释放|大（受限于物理内存/虚拟地址空间）|

栈和静态区的大小在编译期就定了，而实际运行中经常需要“运行时才知道要多大”的内存：

```c
int n;
scanf("%d", &n);
int a[n];      // C99 VLA，栈上分配，n 太大就栈溢出
```

n 可能是 100 万，栈放不下；也可能是 0，浪费。更常见的需求是：**大小运行时决定、生命周期跨越函数、需要长期持有**。这些都必须用堆。

---

## 2. 四个函数

```c
#include <stdlib.h>
void *malloc(size_t size);              // 分配 size 字节，未初始化
void *calloc(size_t nmemb, size_t size); // 分配 nmemb*size 字节，清零
void *realloc(void *ptr, size_t size);   // 调整已分配块大小
void  free(void *ptr);                   // 释放
```

### `malloc`

```c
int *p = malloc(10 * sizeof(int));   // 10 个 int
if (p == NULL) {
    // 分配失败，处理
}

```
要点：

- 返回 `void*`，C 里**不需要强制转换**，`int *p = malloc(...)` 即可
    
- 失败返回 `NULL`，**必须检查**
    
- 内容**未初始化**，是垃圾值
    
- 参数是字节数，习惯写 `n * sizeof(T)`，不要写死 `40`
    

### `calloc`

```c
int *p = calloc(10, sizeof(int));   // 10 个 int，全 0
```

- 参数是“元素个数 × 每个元素大小”
    
- 内容**清零**
    
- 适合需要初始为 0 的场景（计数数组、结构体数组）
    

### `realloc`

```c
int *p = malloc(10 * sizeof(int));
// ... 用着用着不够了
int *q = realloc(p, 20 * sizeof(int));
if (q == NULL) {
    // 扩容失败，p 仍然有效，不要丢
    free(p);
    return;
}
p = q;   // 成功后必须用新指针
```

关键点：

- 可能**原地扩展**，也可能**搬家**到新地址，旧内容自动拷贝
    
- 失败返回 `NULL`，**原指针 `p` 仍然有效**，所以不能写 `p = realloc(p, ...)`，否则失败时 `p` 被覆盖成 `NULL`，原内存泄漏
    
- `realloc(p, 0)` 行为在 C23 前是实现定义，别依赖，要释放就 `free(p)`
    
- 扩容后**新增部分未初始化**
    

### `free`

```c
free(p);
p = NULL;   // 好习惯：防止悬垂指针
```

- 只能 `free` 由 `malloc/calloc/realloc` 返回的指针
    
- `free(NULL)` 是安全的，什么都不做
    
- 不能 `free` 栈上变量、数组名、字符串字面量、指针中间位置
    

---

## 3. 完整流程

```c
#include <stdio.h>
#include <stdlib.h>
int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n <= 0) {
        printf("bad input\n");
        return 1;
    }
    int *a = malloc(n * sizeof(int));
    if (a == NULL) {
        printf("out of memory\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        a[i] = i * i;
    }
    for (int i = 0; i < n; i++) {
        printf("%d ", a[i]);
    }
    printf("\n");
    free(a);
    a = NULL;
    return 0;
}
```

四步：**申请 → 检查 → 使用 → 释放**。

---

## 4. 常见错误（重点）

### 4.1 忘记检查 `NULL`

```c
int *p = malloc(1000000000 * sizeof(int));   // 可能失败
*p = 1;                                       // 崩
```

### 4.2 内存泄漏

```c
void f(void) {
    int *p = malloc(100);
    // 忘了 free
}   // 函数返回，p 丢了，100 字节永远找不回来
```

长期运行的程序（服务器、循环里反复申请）泄漏会耗尽内存。

### 4.3 悬垂指针（use-after-free）

```c
int *p = malloc(sizeof(int));
*p = 42;
free(p);
printf("%d\n", *p);   // 未定义行为，可能打印 42，也可能崩
p = NULL;             // 好习惯

```
### 4.4 重复释放（double free）

```c
int *p = malloc(sizeof(int));
free(p);
free(p);      // 未定义行为，可能破坏堆结构
```

`free` 后立刻置 `NULL` 能避免这个问题，因为 `free(NULL)` 安全。

### 4.5 越界

```c
int *p = malloc(10 * sizeof(int));
p[10] = 1;   // 越界，破坏堆，free 时才崩，很难查
```

堆不像栈有保护页，越界往往悄无声息，直到 `free` 或后续 `malloc` 时崩溃。

### 4.6 用错 `sizeof`

```c
int *p = malloc(10);              // 只给了 10 字节，不够 10 个 int
int *p = malloc(10 * sizeof(int*)); // 应该是 sizeof(int)，不是 sizeof(int*)
```

推荐写 `sizeof(*p)`，和类型解耦：

```c
int *p = malloc(10 * sizeof(*p));

```
### 4.7 `realloc` 直接覆盖原指针

```c
p = realloc(p, new_size);   // 失败时 p 变 NULL，原内存泄漏
```

正确写法见上面 `realloc` 小节。

### 4.8 `free` 非堆指针

```c
int a[10];
free(a);          // 错，栈上数组
char *s = "hello";
free(s);          // 错，字符串字面量
int *p = malloc(10 * sizeof(int));
free(p + 1);      // 错，必须 free 原始返回值
```

---

## 5. 动态数组

### 一维
```c
int *a = malloc(n * sizeof(*a));
// 用法和普通数组一样：a[i]
free(a);

```
### 二维：两种方式

**方式 A：连续内存（推荐）**

```c
int rows = 3, cols = 4;
int *a = malloc(rows * cols * sizeof(*a));
// 访问 a[i][j] 写成 a[i * cols + j]
for (int i = 0; i < rows; i++)
    for (int j = 0; j < cols; j++)
        a[i * cols + j] = i * cols + j;
free(a);
```

一次分配，一次释放，内存连续，缓存友好。缺点是不能写 `a[i][j]`。

**方式 B：指针数组 + 每行单独分配**

```c
int **a = malloc(rows * sizeof(*a));
for (int i = 0; i < rows; i++) {
    a[i] = malloc(cols * sizeof(**a));
}
// 可以用 a[i][j]
for (int i = 0; i < rows; i++)
    for (int j = 0; j < cols; j++)
        a[i][j] = i * cols + j;
for (int i = 0; i < rows; i++) free(a[i]);
free(a);

```
可以用 `a[i][j]`，但行与行不连续，释放要两步，容易漏。

**方式 C：指针数组 + 共享一块连续内存**

```c
int **a = malloc(rows * sizeof(*a));
a[0] = malloc(rows * cols * sizeof(**a));
for (int i = 1; i < rows; i++) a[i] = a[i - 1] + cols;
// a[i][j] 可用，内存连续
free(a[0]);
free(a);
```

兼得 `a[i][j]` 语法和连续性，但要注意释放顺序。

---

## 6. 结构体与动态内存

```c
typedef struct {
    char *name;
    int age;
} Person;
Person *p = malloc(sizeof(*p));
p->name = malloc(100);
strcpy(p->name, "Alice");
p->age = 30;
free(p->name);   // 先释放内部
free(p);         // 再释放结构体
p = NULL;
```

**嵌套分配要逐层释放**，顺序一般是从内到外。

---

## 7. 字符串相关

```c
char *s = malloc(n + 1);   // +1 给 '\0'
strcpy(s, "hello");
free(s);
```

或者：

```c
char *dup = strdup("hello");   // POSIX，不是标准 C，内部 malloc
free(dup);

```
标准 C 没有 `strdup`，自己写：

```c
char *my_strdup(const char *s) {
    size_t n = strlen(s) + 1;
    char *p = malloc(n);
    if (p) memcpy(p, s, n);
    return p;
}
```

---

## 8. 最佳实践清单

1. **申请后立刻检查 `NULL`**
    
2. **每对 `malloc` 配一个 `free`**，写代码时就想好在哪释放
    
3. **`free` 后置 `NULL`**
    
4. **不要 `free` 非堆指针**，不要 `free(p + 1)`，不要重复 `free`
    
5. **`realloc` 用临时变量接返回值**
    
6. **`sizeof(*p)` 比 `sizeof(int)` 更稳**
    
7. **嵌套分配逐层释放**
    
8. **错误路径也要释放**（goto cleanup 模式）
    

错误路径清理模式：

```c
int f(void) {
    int *a = malloc(100);
    int *b = malloc(200);
    int ret = 0;
    if (!a || !b) { ret = -1; goto cleanup; }
    // 正常逻辑
cleanup:
    free(a);
    free(b);
    return ret;
}
```

C 没有异常和 RAII，多资源分配时 `goto cleanup` 是最清晰的写法，Linux 内核也这么用。

---

## 9. 工具

调试动态内存问题靠肉眼很难，用工具：

|工具|用途|
|---|---|
|`valgrind --leak-check=full ./a.out`|检测泄漏、越界、use-after-free|
|AddressSanitizer（`gcc -fsanitize=address`）|编译期插桩，运行时检测|
|UBSan（`-fsanitize=undefined`）|检测未定义行为|

```bash
gcc -g -fsanitize=address,undefined a.c
./a.out
```

有泄漏、越界会直接打印调用栈，比自己猜快得多。

---

## 10. 一句话总结

**动态内存 = 运行时决定大小 + 手动管理生命周期**。核心就是 `malloc/calloc/realloc` 申请、`free` 释放，难点不在函数本身，而在**配对、检查、防泄漏、防悬垂、防越界**。写的时候养成“申请时想好在哪里释放”的习惯，再用 valgrind 或 ASan 兜底。