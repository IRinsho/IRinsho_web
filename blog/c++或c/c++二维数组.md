---
date: 2026-11-29
draft: true
tags:
  - C加加
  - C语言
category: C++
---
# `std::vector<std::vector<int>>` 详解
这是 C++ 里表示"二维数组"最常用、最省心的方式。下面从**创建 → 传参 → 遍历 → 常见坑**讲清。

---

## 1. 创建与初始化

cpp

```cpp
#include <vector>
// 1) m 行 n 列，全部初始化为 0
std::vector<std::vector<int>> a(m, std::vector<int>(n));
// 2) m 行 n 列，全部初始化为 -1
std::vector<std::vector<int>> b(m, std::vector<int>(n, -1));
// 3) 空二维数组，之后逐行 push
std::vector<std::vector<int>> c;
for (int i = 0; i < m; ++i) {
    std::vector<int> row(n);
    for (int j = 0; j < n; ++j) std::cin >> row[j];
    c.push_back(std::move(row));   // 移动，避免拷贝
}
// 4) 初始化列表
std::vector<std::vector<int>> d = {{1, 2, 3}, {4, 5, 6}};
```

> ⚠️ `vector<vector<int>> a(m, n)` **是错的**！第二个参数必须是 `vector<int>`，不是 `int`。  
> 这是初学者最常犯的错。

### 大小

```cpp
a.size();        // 行数 m
a[0].size();     // 列数 n（要求 m > 0）
```

**注意**：`vector<vector<int>>` **不保证每行长度相同**，它是"数组的数组"，不是矩形矩阵。  
如果你要矩形，得自己保证每行都 `n` 个。`a[0].size()` 只是第一行的长度。

---

## 2. 传参：一定用 `const&`

```cpp
// ✅ 只读：const 引用，不拷贝
int fn(const std::vector<std::vector<int>>& a)
{
    int max_val = a[0][0];
    for (const auto& row : a)
        for (int x : row)
            if (x > max_val) max_val = x;
    return max_val;
}
// ✅ 需要修改：非 const 引用
void fill(std::vector<std::vector<int>>& a)
{
    for (auto& row : a)
        for (int& x : row)
            std::cin >> x;
}
```

**为什么必须用引用？**

```cpp
void bad(std::vector<std::vector<int>> a);   // 值传递
```

值传递会**把整个二维数组拷一遍**：先拷 m 个外层 vector，再拷每个 vector 里的 n 个 int。  
m=n=100 时就是 `100×100` 次 int 拷贝 + 100 次堆分配，传个参数就慢几十倍。  
用 `const&` 就是传指针，O(1)。

---

## 3. 遍历的几种写法

```cpp
// 下标遍历（需要 i, j 时用）
for (int i = 0; i < (int)a.size(); ++i)
    for (int j = 0; j < (int)a[i].size(); ++j)
        use(a[i][j]);
// 范围 for（不需要下标时更简洁）
for (const auto& row : a)
    for (int x : row)
        use(x);
// 需要修改
for (auto& row : a)
    for (int& x : row)
        x *= 2;
```

> `row` 一定要用 `const auto&` / `auto&`，否则又是一次行拷贝。

---

## 4. 和 `int[100][100]` 的本质区别

||`int a[100][100]`|`vector<vector<int>>`|
|---|---|---|
|内存布局|**一整块连续**的 10000 个 int|1 个外层 vector 装 100 个指针，每个指针指向**独立分配**的 n 个 int|
|行间是否连续|连续|**不连续**，每行在一块独立堆内存|
|大小|编译期固定|运行期任意|
|行列关系|严格矩形|各行列数可以不同|
|能 `memcpy` 整块吗|能|**不能**（必须逐行）|
|能传给 `int*` 吗|能 `&a[0][0]`|**不能**|
|能传给 `int**` 吗|不能|**也不能**（虽有 100 个指针，但结构不保证）|

### 关键推论

**`vector<vector<int>>` 不能直接当一整块连续内存用**。以下都是错的：
```cpp
// ❌ 错误：各层 vector 内存不连续
memcpy(dst, a.data(), m*n*sizeof(int));
// ❌ 错误：a[0].data() 只是第一行
fn(m, n, &a[0][0]);   // 以为能当 int* 用
// ❌ 错误：类型不兼容
fn(m, n, a.data());   // a.data() 是 vector<int>*
```

**逐元素访问 `a[i][j]` 完全没问题**，因为 `operator[]` 会正确解引用每行的指针。只是别把它想成连续内存。

---

## 5. 常见坑

### 坑 1：`a(m, n)` 编译不过

```cpp
std::vector<std::vector<int>> a(m, n);        // ❌ 无此构造
std::vector<std::vector<int>> a(m, std::vector<int>(n));  // ✅
```

### 坑 2：`a[i].size()` 在空数组上崩

```cpp
std::vector<std::vector<int>> a;   // 空，0 行
a[0].size();    // ❌ 越界崩溃（a[0] 不存在）
a[0][0];        // ❌ 更崩

```
读之前先判 `if (!a.empty())`。

### 坑 3：以为每行一样长

```cpp
std::vector<std::vector<int>> a = {{1}, {1,2,3}, {1,2}};
// a[0].size()=1, a[1].size()=3 —— 不是矩形！
```

需要矩形就自己保证创建时每行同长，或用一维 `vector<int>` 模拟。

### 坑 4：按值传参

见第 2 节，一定要 `const&`。

### 坑 5：想当连续二维数组传给 C 接口

如果某个 C 函数要 `int (*)[N]` 或 `int*`，用 `vector<vector<int>>` 传不过去。这时改用一个**连续一维** `vector<int>` 模拟：

```cpp
// 用一维存 m*n，自己算下标
std::vector<int> flat(m * n);
auto at = [&](int i, int j) -> int& { return flat[i * n + j]; };
at(2, 3) = 42;      // 当 a[2][3] 用
fn(m, n, flat.data());   // 可以传 int* 给 C 接口
```

这才是"想连续内存又要动态大小"的正解。

---

## 6. 完整示例：求最大值

```cpp
#include <iostream>
#include <vector>
int fn(const std::vector<std::vector<int>>& a)
{
    int max_val = a[0][0];
    for (const auto& row : a)
        for (int x : row)
            if (x > max_val) max_val = x;
    return max_val;
}
int main()
{
    int m, n;
    std::cin >> m >> n;
    std::vector<std::vector<int>> a(m, std::vector<int>(n));
    for (auto& row : a)
        for (int& x : row)
            std::cin >> x;
    std::cout << fn(a) << std::endl;
}
```

不需要传 `m, n` 了（`.size()` 自带），不会因为列数不匹配越界，全负数也能返回正确结果，也不用管 `100` 这种魔数。

---

## 7. 什么时候用哪个

- **矩形、大小运行时确定、逐元素访问** → `vector<vector<int>>`，够用。
    
- **要做数学/矩阵运算、对连续内存敏感、要传给 C 接口** → 一维 `vector<int>` + `i*n+j`。
    
- **大小编译期固定** → `std::array<std::array<int, N>, M>` 或普通数组。
    

一句话：`vector<vector<int>>` 赢在**简单、安全、行列可任意**，代价是**内存不连续、多一层指针、比连续数组慢一点点**。对一般算法题和业务代码，这点性能差异可以忽略。