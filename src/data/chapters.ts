import type { ChapterDefinition, ChapterPart } from '../types/models';

/**
 * 『スッキリわかるJava入門 第4版』の章マスタ（第0章〜第18章）。
 * サンプルコード・課題は本アプリ独自の練習用であり、書籍の掲載コードではありません。
 * 新しい章の課題を追加するときは、この配列に starterCode / challenge を追記するだけで
 * 学習章画面・エディタに反映されます（UIの修正は不要）。
 */

export const PART_LABELS: Record<ChapterPart, string> = {
  intro: '導入',
  part1: '第Ⅰ部',
  part2: '第Ⅱ部',
  part3: '第Ⅲ部',
};

export const PART_FILTERS: { id: 'all' | ChapterPart; label: string }[] = [
  { id: 'all', label: 'すべて' },
  { id: 'intro', label: '第0章' },
  { id: 'part1', label: '第Ⅰ部' },
  { id: 'part2', label: '第Ⅱ部' },
  { id: 'part3', label: '第Ⅲ部' },
];

const ch = (
  id: number,
  part: ChapterPart,
  title: string,
  summary: string,
  extra: Partial<ChapterDefinition> = {},
): ChapterDefinition => ({ id, part, partLabel: PART_LABELS[part], title, summary, ...extra });

export const CHAPTERS: ChapterDefinition[] = [
  ch(0, 'intro', 'Javaをはじめよう', 'ソースコード→コンパイル→実行の流れと、main メソッドの基本形をつかむ。', {
    starterTitle: 'はじめての出力',
    starterCode: `public class Main {
    public static void main(String[] args) {
        System.out.println("こんにちは、Java！");
        System.out.println("スキマ時間で一歩ずつ進めましょう。");
    }
}
`,
    challenge: '自分の名前と今日の目標を2行で表示するプログラムに書き換えてみましょう。',
  }),
  ch(1, 'part1', 'プログラムの書き方', 'クラスとメソッドの骨格、変数宣言、データ型、コメントの書き方を覚える。', {
    starterTitle: '変数と型',
    starterCode: `public class Main {
    public static void main(String[] args) {
        // 変数の宣言と代入
        int age = 20;
        double height = 170.5;
        String name = "Duke";
        boolean isStudent = true;

        System.out.println("名前: " + name);
        System.out.println("年齢: " + age);
        System.out.println("身長: " + height);
        System.out.println("学生か: " + isStudent);
    }
}
`,
    challenge: 'final を使って税率の定数を作り、価格から税込価格を計算して表示してみましょう。',
  }),
  ch(2, 'part1', '式と演算子', '算術演算子・代入演算子・型変換・Scanner によるキーボード入力を学ぶ。', {
    starterTitle: '入力して計算',
    starterCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.println("2つの整数を入力してください");
        int a = sc.nextInt();
        int b = sc.nextInt();

        System.out.println("和: " + (a + b));
        System.out.println("差: " + (a - b));
        System.out.println("積: " + (a * b));
        System.out.println("商: " + (a / b));
        System.out.println("余り: " + (a % b));
        System.out.println("小数の商: " + ((double) a / b));
    }
}
`,
    starterStdin: '17 5',
    challenge: '入力した円の半径から面積（半径×半径×3.14）を計算して表示してみましょう。',
  }),
  ch(3, 'part1', '条件分岐と繰り返し', 'if / switch による分岐、while / for による繰り返し、break・continue を使いこなす。', {
    starterTitle: 'FizzBuzz',
    starterCode: `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 15; i++) {
            if (i % 15 == 0) {
                System.out.println("FizzBuzz");
            } else if (i % 3 == 0) {
                System.out.println("Fizz");
            } else if (i % 5 == 0) {
                System.out.println("Buzz");
            } else {
                System.out.println(i);
            }
        }
    }
}
`,
    challenge: 'Scanner で点数を受け取り、80点以上は「A」、60点以上は「B」、それ未満は「C」と表示しましょう。',
  }),
  ch(4, 'part1', '配列', '配列の宣言・初期化・要素の参照、for 文や拡張 for 文での走査を学ぶ。', {
    starterTitle: '合計と平均',
    starterCode: `public class Main {
    public static void main(String[] args) {
        int[] scores = { 72, 85, 90, 64, 78 };
        int sum = 0;
        for (int s : scores) {
            sum += s;
        }
        double avg = (double) sum / scores.length;
        System.out.println("人数: " + scores.length);
        System.out.println("合計: " + sum);
        System.out.println("平均: " + avg);
    }
}
`,
    challenge: '配列の中から最大値と最小値を探して表示してみましょう。',
  }),
  ch(5, 'part1', 'メソッド', 'メソッドの定義と呼び出し、引数・戻り値、オーバーロードを理解する。', {
    starterTitle: 'メソッドで計算',
    starterCode: `public class Main {
    public static void main(String[] args) {
        int total = add(10, 20);
        System.out.println("合計: " + total);
        greet("Java");
        System.out.println("面積: " + area(3.0));
    }

    static int add(int x, int y) {
        return x + y;
    }

    static void greet(String name) {
        System.out.println("Hello, " + name + "!");
    }

    static double area(double r) {
        return r * r * 3.14;
    }
}
`,
    challenge: '整数の配列を受け取って合計を返すメソッド sumOf(int[] nums) を作ってみましょう。',
  }),
  ch(6, 'part1', '複数クラスを用いた開発', 'クラスを分けて開発する考え方、パッケージと import の役割を知る。', {
    starterTitle: '複数クラス（1ファイル形式）',
    starterCode: `// ブラウザ実行では1ファイルにまとめます。
// main を持つクラスだけを public class Main にし、
// 補助クラスは public を付けずに同じファイルに書きます。
public class Main {
    public static void main(String[] args) {
        int result = Calc.square(7);
        System.out.println("7の2乗: " + result);
        Greeter.hello("Duke");
    }
}

class Calc {
    static int square(int n) {
        return n * n;
    }
}

class Greeter {
    static void hello(String name) {
        System.out.println("こんにちは、" + name + "さん");
    }
}
`,
    challenge: '税込計算をする TaxCalc クラスを追加し、main から呼び出して結果を表示しましょう。',
  }),
  ch(7, 'part2', 'オブジェクト指向をはじめよう', 'オブジェクト指向の目的と、現実世界をクラスとして捉える考え方を理解する。'),
  ch(8, 'part2', 'インスタンスとクラス', 'クラス定義からインスタンスを生成し、フィールドとメソッドを使う。'),
  ch(9, 'part2', 'さまざまなクラス機構', 'コンストラクタ、static メンバ、参照の仕組みなどクラスの機能を広げる。'),
  ch(10, 'part2', '継承', 'extends による継承、オーバーライド、super の使い方を学ぶ。'),
  ch(11, 'part2', '高度な継承', '抽象クラスとインタフェースで、継承の設計を柔軟にする。'),
  ch(12, 'part2', '多態性', '親の型で子のインスタンスを扱い、呼び出し先が切り替わる仕組みを理解する。'),
  ch(13, 'part2', 'カプセル化', 'アクセス修飾子と getter / setter で、データを安全に守る。'),
  ch(14, 'part3', 'Javaを支える標準クラス', 'Object クラスや equals / hashCode / toString などの基本を学ぶ。'),
  ch(15, 'part3', '文字列と日付の扱い', 'String / StringBuilder / 正規表現 / 日付時刻 API を使いこなす。'),
  ch(16, 'part3', 'コレクション', 'ArrayList / HashMap などのコレクションとジェネリクスを使う。'),
  ch(17, 'part3', '例外', 'try-catch-finally、例外の種類、throws による例外処理を学ぶ。'),
  ch(18, 'part3', 'まだまだ広がるJavaの世界', 'ラムダ式やストリームなど、さらに先の Java の世界に触れる。'),
];

export const TOTAL_CHAPTERS = CHAPTERS.length;

export function findChapter(id: number): ChapterDefinition | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export const BLANK_TEMPLATE = `public class Main {
    public static void main(String[] args) {
        
    }
}
`;
