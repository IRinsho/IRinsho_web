---
draft: true
date: 2026-12-02
---
# 一、先理解结构体是什么

结构体（`struct`）是把多个不同类型的数据打包成一个整体，用来描述一个复杂对象。

```c
// C 和 C++ 都支持这种最基础的定义
struct Student {
    int id;
    char name[20];
    float score;
};
```

这个定义只是创建了一个**类型模板**，不分配内存。真正定义变量时才分配内存。

C 和 C++ 的结构体在“基础用法”上几乎一样，但 C++ 的结构体多了很多面向对象的能力。下面逐项对照。

---

# 二、定义结构体类型

## C 语言

```c
struct Student {
    int id;
    char name[20];
    float score;
};
```

- 类型名是 `struct Student`。
    
- 花括号后面的分号不能少。
    
- 结构体里只能有数据成员，不能有函数。
    

## C++
```cpp
struct Student {
    int id;
    char name[20];
    float score;
};
```

- 类型名可以直接写 `Student`。
    
- 也可以写 `struct Student`，C++ 兼容 C 的写法。
    
- 结构体里可以有函数、构造函数、访问控制等（后面讲）。
    

**关键区别：**

|项目|C|C++|
|---|---|---|
|类型名|`struct Student`|`Student` 或 `struct Student`|
|能否有成员函数|不能|能|
|默认访问权限|没有访问控制概念|`public`|

---

# 三、定义变量

## C 语言

```c
struct Student s1;
struct Student s2;
```

C 里必须带上 `struct`，除非用了 `typedef`。

## C++

```cpp
Student s1;
Student s2;
```

C++ 里 `Student` 已经是完整类型名，不需要 `struct`。

也可以：

```cpp
struct Student s1;   // C++ 也合法，兼容 C
```

**对比：**
```c
// C
struct Student s;
```

```cpp
// C++
Student s;
```

---

# 四、typedef 简化写法

## C 语言里非常常用

```c
typedef struct Student {
    int id;
    char name[20];
    float score;
} Student;
```

之后可以写：

```c
Student s1;
Student s2;
```

也可以省略标签：
```c
typedef struct {
    int id;
    char name[20];
    float score;
} Student;
```

## C++ 里通常不需要

```cpp
struct Student {
    int id;
    char name[20];
    float score;
};
```

直接就能写 `Student s;`，不需要 `typedef`。

C++ 里写 `typedef struct Student { ... } Student;` 也合法，但没必要。

**对比：**

```c
// C 推荐写法
typedef struct {
    int id;
    char name[20];
} Student;

```
```cpp
// C++ 直接写
struct Student {
    int id;
    char name[20];
};
```

---

# 五、初始化

## C 语言

### 按顺序初始化

```c
struct Student s = {1, "Tom", 90.5f};
```

### 部分初始化

```c
struct Student s = {1, "Tom"};   // score 被初始化为 0
```

### 指定初始化器（C99）

```c
struct Student s = {
    .id = 1,
    .name = "Tom",
    .score = 90.5f
};
```

## C++

### 聚合初始化

```cpp
Student s{1, "Tom", 90.5f};
```

也支持等号形式：

```cpp
Student s = {1, "Tom", 90.5f};
```

### C++20 指定初始化器

```cpp
Student s{
    .id = 1,
    .name = "Tom",   // 注意：C++20 对字符数组的指定初始化支持有限
    .score = 90.5f
};
```

C++20 的指定初始化要求按成员声明顺序，且不能跳过成员。实际写字符数组时，C++ 里更常用 `std::string`：

```cpp
struct Student {
    int id;
    std::string name;
    double score;
};
Student s{1, "Tom", 90.5};
```

**对比：**

```c
// C
struct Student s = {1, "Tom", 90.5f};
```

```cpp
// C++
Student s{1, "Tom", 90.5};
```

---

# 六、访问成员

## C 和 C++ 都一样

结构体变量用 `.`：

```c
struct Student s = {1, "Tom", 90.5f};
printf("%d\n", s.id);
```

```cpp
Student s{1, "Tom", 90.5};
std::cout << s.id << "\n";
```

结构体指针用 `->`：

```c
struct Student *p = &s;
printf("%d\n", p->id);
```

```cpp
Student *p = &s;
std::cout << p->id << "\n";
```

`p->id` 等价于 `(*p).id`。

**这一部分 C 和 C++ 完全一致。**

---

# 七、字符数组赋值问题

## C 语言

```c
struct Student {
    int id;
    char name[20];
};
struct Student s;
s.name = "Tom";        // 错误
strcpy(s.name, "Tom"); // 正确
```

因为 `name` 是数组，数组名不能整体赋值。

## C++

如果用 C 风格字符数组，问题一样：

```cpp
struct Student {
    int id;
    char name[20];
};
Student s;
s.name = "Tom";        // 错误
strcpy(s.name, "Tom"); // 正确
```

但 C++ 更推荐用 `std::string`：

```cpp
#include <string>
struct Student {
    int id;
    std::string name;
    double score;
};
Student s;
s.name = "Tom";   // 正确，std::string 支持赋值
```

**对比：**

|项目|C|C++|
|---|---|---|
|字符串成员常用类型|`char name[20]`|`std::string`|
|能否直接赋值|不能|`std::string` 可以|

---

# 八、结构体作为函数参数

## C 语言

### 值传递

```c
void print_student(struct Student s) {
    printf("%d %s %.1f\n", s.id, s.name, s.score);
}
```

会复制整个结构体。

### 传指针（推荐）

```c
void print_student(const struct Student *p) {
    printf("%d %s %.1f\n", p->id, p->name, p->score);
}
int main(void) {
    struct Student s = {1, "Tom", 90.5f};
    print_student(&s);
    return 0;
}
```

## C++

### 值传递

```cpp
void print_student(Student s) {
    std::cout << s.id << " " << s.name << " " << s.score << "\n";
}
```

### 传常量引用（C++ 推荐）

```cpp
void print_student(const Student &s) {
    std::cout << s.id << " " << s.name << " " << s.score << "\n";
}
```

调用：

```cpp
Student s{1, "Tom", 90.5};
print_student(s);
```

C++ 的引用避免了复制，又不用写指针语法，这是 C++ 比 C 更方便的地方。

**对比：**

|方式|C|C++|
|---|---|---|
|值传递|支持，会复制|支持，会复制|
|指针传递|`const struct Student *p`|`const Student *p`|
|引用传递|不支持|`const Student &s`，推荐|

---

# 九、结构体作为返回值

## C 语言
```c
struct Student make_student(int id, const char *name, float score) {
    struct Student s;
    s.id = id;
    strcpy(s.name, name);
    s.score = score;
    return s;
}
```

调用：

```c
struct Student s = make_student(1, "Tom", 90.5f);
```

## C++

```cpp
Student make_student(int id, std::string name, double score) {
    return Student{id, name, score};
}
int main() {
    Student s = make_student(1, "Tom", 90.5);
}
```

C++ 有返回值优化（RVO/NRVO），返回结构体通常效率很高。

**对比：** 两边都支持返回结构体，C++ 写法更简洁。

---

# 十、结构体数组

## C 语言
```c
struct Student students[3] = {
    {1, "Tom", 90.5f},
    {2, "Jerry", 88.0f},
    {3, "Alice", 95.0f}
};
for (int i = 0; i < 3; i++) {
    printf("%d %s %.1f\n",
           students[i].id,
           students[i].name,
           students[i].score);
}
```

## C++

```cpp
Student students[3] = {
    {1, "Tom", 90.5},
    {2, "Jerry", 88.0},
    {3, "Alice", 95.0}
};
for (int i = 0; i < 3; i++) {
    std::cout << students[i].id << " "
              << students[i].name << " "
              << students[i].score << "\n";
}
```

C++ 还可以用 `std::vector`：
```cpp
#include <vector>
std::vector<Student> students = {
    {1, "Tom", 90.5},
    {2, "Jerry", 88.0},
    {3, "Alice", 95.0}
};
for (const auto &s : students) {
    std::cout << s.id << " " << s.name << " " << s.score << "\n";
}
```

**对比：**

|项目|C|C++|
|---|---|---|
|普通数组|支持|支持|
|动态数组|手动 `malloc/free`|`std::vector` 更常用|
|遍历|下标/指针|下标/范围 for|

---

# 十一、结构体嵌套

## C 和 C++ 都支持

```c
struct Date {
    int year;
    int month;
    int day;
};
struct Student {
    int id;
    char name[20];
    struct Date birthday;
};
```

使用：

```c
struct Student s;
s.id = 1;
strcpy(s.name, "Tom");
s.birthday.year = 2005;
s.birthday.month = 8;
s.birthday.day = 15;
```

C++：

```cpp
struct Date {
    int year;
    int month;
    int day;
};
struct Student {
    int id;
    std::string name;
    Date birthday;
};
Student s;
s.id = 1;
s.name = "Tom";
s.birthday.year = 2005;
```

C++ 里嵌套结构体类型名不需要写 `struct`。

---

# 十二、结构体包含自身指针（链表节点）

## C 语言

```c
struct Node {
    int value;
    struct Node *next;
};
```

注意必须用 `struct Node *`，因为 C 里类型名是 `struct Node`。

## C++

```cpp
struct Node {
    int value;
    Node *next;
};
```

C++ 里直接写 `Node *` 即可。

两边都不能直接包含自身实例：

```c
struct Node {
    int value;
    struct Node next;   // 错误，无限大小
};
```

**对比：**

```c
// C
struct Node *next;
```

```cpp
// C++
Node *next;
```

---

# 十三、结构体整体赋值

## C 和 C++ 都支持

```c
struct Student s1 = {1, "Tom", 90.5f};
struct Student s2;
s2 = s1;   // 合法，逐成员复制
```

```cpp
Student s1{1, "Tom", 90.5};
Student s2;
s2 = s1;   // 合法
```

但这是**浅拷贝**。如果结构体里有指针成员，复制的是指针地址，不是指针指向的内容。

---

# 十四、结构体比较

## C 语言

不能用 `==` 直接比较：

```c
if (s1 == s2) { }   // 错误
```

要逐成员比较：

```c
if (s1.id == s2.id &&
    strcmp(s1.name, s2.name) == 0 &&
    s1.score == s2.score) {
    printf("相同\n");
}

```
## C++

默认也不能直接 `==`：

```cpp
if (s1 == s2) { }   // 错误，除非重载了 operator==
```

C++ 可以重载运算符：

```cpp
#include <string>
struct Student {
    int id;
    std::string name;
    double score;
    bool operator==(const Student &other) const {
        return id == other.id &&
               name == other.name &&
               score == other.score;
    }
};
```

之后就可以：

```cpp
if (s1 == s2) {
    std::cout << "相同\n";
}
```

C++20 还可以用 `= default`：

```cpp
struct Student {
    int id;
    std::string name;
    double score;
    bool operator==(const Student &) const = default;
};
```

**对比：**

|项目|C|C++|
|---|---|---|
|默认 `==`|不支持|不支持|
|自定义比较|写函数逐成员比较|重载 `operator==`|

---

# 十五、内存布局与 sizeof

C 和 C++ 都可能有**内存对齐填充**。

```c
struct A {
    char c;
    int i;
};

```
`sizeof(struct A)` 通常不是 5，而是 8（取决于平台）。

C++：

```cpp
struct A {
    char c;
    int i;
};
sizeof(A);   // 通常也是 8
```

两边都可以用 `sizeof` 获取实际大小。不要假设等于成员大小之和。

C++ 还有 `alignas`、`#pragma pack` 等控制对齐的方式，C 也有 `#pragma pack` 和 C11 的 `_Alignas`。

---

# 十六、C++ 结构体独有/更强的特性

下面这些是 C 结构体没有的。

## 16.1 成员函数

```cpp
struct Student {
    int id;
    std::string name;
    double score;
    void print() const {
        std::cout << id << " " << name << " " << score << "\n";
    }
};
int main() {
    Student s{1, "Tom", 90.5};
    s.print();
}

```
C 里只能写独立函数：
```c
void print_student(const struct Student *p) {
    printf("%d %s %.1f\n", p->id, p->name, p->score);
}
```

## 16.2 构造函数

```cpp
struct Student {
    int id;
    std::string name;
    double score;
    Student(int i, std::string n, double s)
        : id(i), name(std::move(n)), score(s) {}
};
Student s(1, "Tom", 90.5);
```

C 没有构造函数，只能手动赋值或写初始化函数。

## 16.3 访问控制

```cpp
struct Student {
public:
    int id;
private:
    double score;
public:
    double get_score() const { return score; }
};
```

C 结构体没有 `public/private/protected`。

注意：`struct` 默认是 `public`，`class` 默认是 `private`。

## 16.4 继承

```cpp
struct Person {
    std::string name;
};
struct Student : Person {
    int id;
};

```
C 结构体不支持继承。

## 16.5 运算符重载

```cpp
struct Point {
    int x, y;
    Point operator+(const Point &other) const {
        return {x + other.x, y + other.y};
    }
};
Point p3 = p1 + p2;

```
C 不支持。

## 16.6 默认成员初始化
```cpp
struct Student {
    int id = 0;
    std::string name = "unknown";
    double score = 0.0;
};
Student s;   // id=0, name="unknown", score=0.0
```

C 结构体不能这样写默认值（C 里只能靠初始化或手动赋值）。

## 16.7 模板

```cpp
template <typename T>
struct Box {
    T value;
};
Box<int> b{42};

```
C 没有模板。

---

# 十七、C++ 的 struct 和 class 有什么区别？

这是 C++ 初学者常问的。

|特性|`struct`|`class`|
|---|---|---|
|默认成员访问权限|`public`|`private`|
|默认继承方式|`public`|`private`|

其他能力完全一样：都能有构造函数、成员函数、继承、模板、运算符重载等。

```cpp
struct A {
    int x;   // public
};
class B {
    int x;   // private
};

```
可以简单记：**C++ 的 struct 就是默认 public 的 class。**

---

# 十八、完整对照示例

## C 版本

```c
#include <stdio.h>
#include <string.h>
typedef struct {
    int id;
    char name[20];
    float score;
} Student;
void print_student(const Student *p) {
    printf("学号: %d\n", p->id);
    printf("姓名: %s\n", p->name);
    printf("成绩: %.1f\n", p->score);
}
int main(void) {
    Student s1 = {1, "Tom", 90.5f};
    Student s2;
    s2.id = 2;
    strcpy(s2.name, "Jerry");
    s2.score = 88.0f;
    print_student(&s1);
    print_student(&s2);
    Student students[2] = {
        {1, "Tom", 90.5f},
        {2, "Jerry", 88.0f}
    };
    for (int i = 0; i < 2; i++) {
        printf("%d %s %.1f\n",
               students[i].id,
               students[i].name,
               students[i].score);
    }
    return 0;
}
```

## C++ 版本

```cpp
#include <iostream>
#include <string>
#include <vector>
struct Student {
    int id;
    std::string name;
    double score;
    void print() const {
        std::cout << "学号: " << id << "\n";
        std::cout << "姓名: " << name << "\n";
        std::cout << "成绩: " << score << "\n";
    }
};
int main() {
    Student s1{1, "Tom", 90.5};
    Student s2{2, "Jerry", 88.0};
    s1.print();
    s2.print();
    std::vector<Student> students = {
        {1, "Tom", 90.5},
        {2, "Jerry", 88.0}
    };
    for (const auto &s : students) {
        std::cout << s.id << " " << s.name << " " << s.score << "\n";
    }
}
```

---

# 十九、初学者常见错误（C/C++ 对照）

|错误|C 语言|C++|
|---|---|---|
|定义结构体后忘分号|错|错|
|漏写 `struct`|错（除非 typedef）|不必要|
|字符数组直接赋值|错，用 `strcpy`|用 `std::string` 可避免|
|指针用 `.` 访问|错，用 `->`|错，用 `->`|
|直接用 `==` 比较结构体|错|错，除非重载|
|以为 `sizeof` 等于成员之和|错，有对齐|错，有对齐|
|结构体里有指针时整体赋值|浅拷贝|浅拷贝|

---

# 二十、学习建议

第一次接触结构体，按这个顺序练：

1. 定义一个 `Student` 结构体，包含学号、姓名、成绩。
    
2. 定义变量，用 `.` 赋值并打印。
    
3. 定义结构体指针，用 `->` 访问。
    
4. 写一个函数，接收结构体指针，打印信息。
    
5. 定义结构体数组，循环打印。
    
6. 用 `typedef` 简化 C 的写法。
    
7. 写一个链表节点 `struct Node { int value; struct Node *next; };`。
    
8. C++ 里给结构体加一个成员函数 `print()`。
    
9. C++ 里用 `std::string` 替代 `char[]`。
    
10. C++ 里用 `std::vector<Student>` 替代固定数组。
    

**一句话总结：**

> C 的结构体是“数据打包工具”，主要装数据；C++ 的结构体是“默认 public 的类”，既能装数据，也能装函数、构造、继承和运算符重载。基础语法两边相通，但 C++ 写起来更简洁、能力更强。

例题[结构体例题](结构体例题.md)