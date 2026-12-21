
export namespace AST {
    namespace Fragment {
        /** Hoisted statements first, then the rest, each group in source order. */
        type Statements = AST.Statement.Node[];
    }

    namespace Tokens {
        type BinaryOperator = "or" | "and" | "<" | ">" | "<=" | ">=" | "!=" | "==" | ".." | "+" | "-" | "*" | "/" | "%" | "^";

        type Time = "ms" | "millisecond" | "milliseconds" | "s" | "second" | "seconds" | "m" | "min" | "minute" | "minutes" | "h" | "hr" | "hour" | "hours";

        type Dimension = "px";

        type Channel = "tab" | "popup" | "dialog" | "download" | "network" | "navigation";

        type Click = "left" | "right" | "middle" | "double";

        type Navigation = "back" | "forward" | "reload";

        type Edge = "top" | "bottom" | "left" | "right";
    }

    namespace Literal {
        /** "myString" */
        interface String {
            type: "literal";
            kind: "string";
            data: { value: string };
        }

        /** 42 */
        interface Number {
            type: "literal";
            kind: "number";
            data: { value: number };
        }

        /**
         * TRUE
         * FALSE
         */
        interface Boolean {
            type: "literal";
            kind: "boolean";
            data: { value: boolean };
        }

        /** NULL */
        interface Null {
            type: "literal";
            kind: "null";
            data: { value: null };
        }

        /** $(mySelector) */
        interface CssSelector {
            type: "literal";
            kind: "css-selector";
            data: { value: string };
        }

        type Node = AST.Literal.String | AST.Literal.Number | AST.Literal.Boolean | AST.Literal.Null | AST.Literal.CssSelector;
    }

    namespace Expression {

        /**
         * myLeft OR myRight
         * myLeft AND myRight
         * myLeft == myRight
         * myLeft + myRight
         */
        interface Binary {
            type: "expression";
            kind: AST.Tokens.BinaryOperator;
            data: { inputs: [left: AST.Expression.Node, right: AST.Expression.Node] };
        }

        /**
         * myTarget HAS myState myValue
         * myTarget HASNT myState myValue
         */
        interface Has {
            type: "expression";
            kind: "has" | "hasnt";
            data: { inputs: [target: AST.Expression.Node, value: AST.Expression.Node]; function: string };
        }

        /**
         * myTarget IS myState
         * myTarget ISNT myState
         */
        interface Is {
            type: "expression";
            kind: "is" | "isnt";
            data: { inputs: [target: AST.Expression.Node]; function: string };
        }

        /** myValue BETWEEN myFrom TO myTo */
        interface Between {
            type: "expression";
            kind: "between";
            data: { inputs: [value: AST.Expression.Node, from: AST.Expression.Node, to: AST.Expression.Node] };
        }

        /**
         * NOT myValue
         * !myValue
         */
        interface Not {
            type: "expression";
            kind: "!";
            data: { inputs: [value: AST.Expression.Node] };
        }

        /** myVariable */
        interface Reference {
            type: "expression";
            kind: "reference";
            data: { inputs: []; name: string };
        }

        /**
         * myRoot.myKey
         * myRoot[myKey]
         * myRoot'S myKey
         */
        interface Accessor {
            type: "expression";
            kind: "accessor";
            data: { inputs: [root: AST.Expression.Node]; path: [AST.Expression.Node, ...AST.Expression.Node[]] };
        }

        /** (myExpression) */
        interface Group {
            type: "expression";
            kind: "group";
            data: { inputs: [value: AST.Expression.Node] };
        }

        /** [myItem, myItem] */
        interface Array {
            type: "expression";
            kind: "array";
            data: { inputs: AST.Expression.Node[] };
        }

        /** { myKey: myValue, ...mySpread } */
        interface Object {
            type: "expression";
            kind: "object";
            data: { inputs: []; properties: AST.Expression.Fragment.Property[] };
        }

        /**
         * myFunc(myArg, myArg)
         * (myExpression)(myArg)
         */
        interface Call {
            type: "expression";
            kind: "call";
            data: { inputs: [callee: AST.Expression.Node, ...args: AST.Expression.Node[]] };
        }

        /**
         * ANY { myCondition, myCondition }
         * ALL { myCondition, myCondition }
         */
        interface LogicalConnector {
            type: "expression";
            kind: "any" | "all";
            data: { inputs: []; conditions: [AST.Expression.Node, ...AST.Expression.Node[]] };
        }

        /** 1 HOUR 30 MINUTES */
        interface DurationList {
            type: "expression";
            kind: "duration-list";
            data: { inputs: AST.Expression.Duration[] };
        }

        /** 30 SECONDS */
        interface Duration {
            type: "expression";
            kind: "duration";
            data: { inputs: []; value: number; unit: AST.Tokens.Time };
        }

        /** 100 PX */
        interface Dimension {
            type: "expression";
            kind: "dimension";
            data: { inputs: []; value: number; unit: AST.Tokens.Dimension };
        }

        /**
         * NEW TAB
         * NEW SESSION
         * NEW INCOGNITO
         * NEW TIMER
         */
        interface New {
            type: "expression";
            kind: "new";
            data: { inputs: []; construct: "tab" | "session" | "incognito" | "timer" };
        }

        /**
         * NEXT TAB myEvent
         * NEXT myExpression
         */
        interface NextEvent {
            type: "expression";
            kind: "next";
            data:
                | { inputs: []; event: AST.Statement.EventListener.Fragment.Event }
                | { inputs: [source: AST.Expression.Node] };
        }

        /**
         * EVERY TAB myEvent
         * EVERY myExpression
         */
        interface EveryEvent {
            type: "expression";
            kind: "every";
            data:
                | { inputs: []; event: AST.Statement.EventListener.Fragment.Event }
                | { inputs: [source: AST.Expression.Node] };
        }

        /**
         * RANGE myFrom TO myTo
         * RANGE myFrom, +myStep TO myTo
         */
        interface Range {
            type: "expression";
            kind: "range";
            data: {
                inputs:
                    | [from: AST.Expression.Node, to: AST.Expression.Node]
                    | [from: AST.Expression.Node, to: AST.Expression.Node, incrementer: AST.Expression.Fragment.Step];
            };
        }

        namespace Fragment {
            /**
             * myKey: myValue
             * myKey
             * ...mySpread
             */
            type Property =
                | { type: "property"; kind: "value"; data: { key: string; value: AST.Expression.Node } }
                | { type: "property"; kind: "spread"; data: AST.Expression.Node };

            /**
             * +myStep
             * -myStep
             */
            interface Step {
                type: "expression";
                kind: "step";
                data: { inputs: [value: AST.Expression.Node]; direction: "+" | "-" };
            }

            /**
             * TOP
             * BOTTOM
             * LEFT
             * RIGHT
             */
            interface Edge {
                type: "expression";
                kind: "edge";
                data: { inputs: []; edge: AST.Tokens.Edge };
            }
        }

        type Node =
            | AST.Expression.New
            | AST.Expression.NextEvent
            | AST.Expression.EveryEvent
            | AST.Expression.Binary
            | AST.Expression.Has
            | AST.Expression.Is
            | AST.Expression.Between
            | AST.Expression.Not
            | AST.Literal.Node
            | AST.Expression.Group
            | AST.Expression.Call
            | AST.Expression.Array
            | AST.Expression.Object
            | AST.Expression.LogicalConnector
            | AST.Expression.DurationList
            | AST.Expression.Dimension
            | AST.Expression.Reference
            | AST.Expression.Accessor;
    }

    namespace Action {

        /**
         * CLEAR myTarget
         * PRESS myKey
         * FOCUS myTarget
         * BLUR myTarget
         * UNFOCUS myTarget
         * RESTART myTarget
         */
        interface Simple {
            type: "action";
            kind: "clear" | "press" | "focus" | "blur" | "unfocus" | "restart";
            data: { inputs: [target: AST.Expression.Node] };
        }

        /** NAVIGATE TO myDestination */
        interface NavigateTo {
            type: "action";
            kind: "navigate";
            data: { inputs: [destination: AST.Expression.Node] };
        }

        /**
         * NAVIGATE BACK
         * NAVIGATE FORWARD
         * NAVIGATE RELOAD
         */
        interface NavigateDirection {
            type: "action";
            kind: "navigate";
            data: { inputs: []; direction: AST.Tokens.Navigation };
        }

        /**
         * CLICK myTarget
         * DOUBLE CLICK myTarget myBehavior
         */
        interface Click {
            type: "action";
            kind: "click";
            data: {
                inputs: [target: AST.Expression.Node];
                button: AST.Tokens.Click; // Default: right
                behavior?: string;
            };
        }

        /**
         * TYPE myContent IN myTarget
         * TYPE myContent myBehavior IN myTarget
         */
        interface Type {
            type: "action";
            kind: "type";
            data: {
                inputs: [content: AST.Expression.Node, target: AST.Expression.Node];
                behavior?: string;
            };
        }

        /**
         * HOVER myTarget
         * HOVER myTarget myBehavior
         */
        interface Hover {
            type: "action";
            kind: "hover";
            data: { inputs: [target: AST.Expression.Node]; behavior?: string };
        }

        /**
         * DRAG mySource TO myDestination
         * DRAG mySource myBehavior TO myDestination
         */
        interface Drag {
            type: "action";
            kind: "drag";
            data: { inputs: [source: AST.Expression.Node, destination: AST.Expression.Node]; behavior?: string };
        }

        /**
         * SCROLL TO myTarget
         * SCROLL myBehavior TO TOP
         */
        interface Scroll {
            type: "action";
            kind: "scroll";
            data: { inputs: [target: AST.Expression.Node | AST.Expression.Fragment.Edge]; behavior?: string };
        }

        /**
         * FIND myTarget
         * FIND EVERY myTarget
         */
        interface Find {
            type: "action";
            kind: "find";
            data: { inputs: [target: AST.Expression.Node]; every: boolean };
        }

        /**
         * CLOSE TAB
         * CLOSE POPUP
         */
        interface Close {
            type: "action";
            kind: "close";
            data: { inputs: []; target: "tab" | "popup" };
        }

        /** RESIZE TAB TO myWidth myHeight */
        interface Resize {
            type: "action";
            kind: "resize";
            data: { inputs: [width: AST.Expression.Node, height: AST.Expression.Node] };
        }

        /** UPLOAD myFile TO myTarget */
        interface Upload {
            type: "action";
            kind: "upload";
            data: { inputs: [file: AST.Expression.Node, target: AST.Expression.Node] };
        }

        type Node =
            | AST.Action.Simple
            | AST.Action.NavigateTo
            | AST.Action.NavigateDirection
            | AST.Action.Click
            | AST.Action.Type
            | AST.Action.Hover
            | AST.Action.Drag
            | AST.Action.Scroll
            | AST.Action.Find
            | AST.Action.Close
            | AST.Action.Resize
            | AST.Action.Upload;
    }

    namespace Block {
        /** IMPORT "myFile" myStatements */
        interface Script {
            type: "block";
            kind: "script";
            data: { inputs: []; imports?: AST.Statement.Import[]; statements: AST.Fragment.Statements };
        }

        /** TEST SUITE "myName" { myStatements } */
        interface TestSuite {
            type: "block";
            kind: "test-suite";
            data: { inputs: []; name: string; statements: AST.Fragment.Statements };
        }

        /**
         * IF myCondition { myStatements }
         * IF myCondition { myStatements } ELSE { myStatements }
         * IF CANT VERIFY myExpression { myStatements }
         */
        interface If {
            type: "block";
            kind: "if";
            data: { inputs: [condition: AST.Expression.Node | AST.Statement.Verify]; statements: AST.Fragment.Statements; else?: AST.Fragment.Statements };
        }

        /** WHILE myCondition { myStatements } */
        interface While {
            type: "block";
            kind: "while";
            data: { inputs: []; condition: AST.Expression.Node; statements: AST.Fragment.Statements };
        }

        /** UNTIL myCondition { myStatements } */
        interface Until {
            type: "block";
            kind: "until";
            data: { inputs: []; condition: AST.Expression.Node; statements: AST.Fragment.Statements };
        }

        /**
         * FOR myValue IN myIterable { myStatements }
         * FOR myKey, myValue IN myIterable { myStatements }
         * FOR myValue IN RANGE myFrom TO myTo { myStatements }
         */
        interface For {
            type: "block";
            kind: "for";
            data: {
                inputs: [iterable: AST.Expression.Node | AST.Expression.Range];
                key: string | null;
                value: string;
                statements: AST.Fragment.Statements;
            };
        }

        /** TRY { myStatements } */
        interface Try {
            type: "block";
            kind: "try";
            data: { inputs: []; statements: AST.Fragment.Statements };
        }

        /** WITHIN myContext { myStatements } */
        interface Within {
            type: "block";
            kind: "within";
            data: { inputs: [context: AST.Expression.Node]; statements: AST.Fragment.Statements };
        }

        /** WITHIN EVERY myContext { myStatements } */
        interface WithinEvery {
            type: "block";
            kind: "within-every";
            data: { inputs: [context: AST.Expression.Node]; statements: AST.Fragment.Statements };
        }

        type Node =
            | AST.Block.Script
            | AST.Block.TestSuite
            | AST.Block.If
            | AST.Block.While
            | AST.Block.Until
            | AST.Block.For
            | AST.Block.Try
            | AST.Block.Within
            | AST.Block.WithinEvery;
    }

    namespace Statement {
        /** IMPORT "myFile" */
        interface Import {
            type: "import";
            value: string;
        }

        namespace Define {
            /**
             * DEFINE FUNCTION myFunc(myArg) { myStatements }
             * DEFINE BROWSER BEHAVIOR FUNCTION myFunc(myArg) { myStatements }
             */
            interface NativeFunction {
                type: "define";
                kind: "function";
                hoisted: true;
                data: {
                    inputs: [];
                    name: AST.Statement.Define.Fragment.FunctionName;
                    args: string[];
                    statements: AST.Fragment.Statements;
                    browser: boolean;
                    behavior: boolean;
                };
            }

            /**
             * DEFINE JS myFunc(myArg) { mySource }
             * DEFINE BROWSER BEHAVIOR JAVASCRIPT myFunc(myArg) { mySource }
             */
            interface JavaScriptFunction {
                type: "define";
                kind: "function";
                hoisted: true;
                data: {
                    inputs: [];
                    name: AST.Statement.Define.Fragment.FunctionName;
                    args: string[];
                    source: AST.Statement.Fragment.JsBlock;
                    browser: boolean;
                    behavior: boolean;
                };
            }

            /** DEFINE BEHAVIOR myName = { myKey: myValue } */
            interface Behavior {
                type: "define";
                kind: "behavior";
                hoisted: true;
                data: { inputs: [value: AST.Expression.Object]; name: string };
            }

            namespace Fragment {
                interface FunctionName {
                    name: string;
                    namespace?: string;
                }
            }

            type Node = AST.Statement.Define.NativeFunction | AST.Statement.Define.JavaScriptFunction | AST.Statement.Define.Behavior;
        }

        namespace EventListener {
            /**
             * BEFORE TAB myEvent { myStatements }
             * BEFORE myExpression { myStatements }
             * NOW BEFORE TAB myEvent { myStatements }
             */
            interface Before {
                type: "event-listener";
                kind: "before";
                hoisted: boolean;
                data:
                | { inputs: []; event: AST.Statement.EventListener.Fragment.Event; statements: AST.Fragment.Statements }
                | { inputs: [source: AST.Expression.Node]; statements: AST.Fragment.Statements };
            }

            /**
             * AFTER TAB myEvent { myStatements }
             * AFTER myExpression { myStatements }
             * NOW AFTER TAB myEvent { myStatements }
             */
            interface After {
                type: "event-listener";
                kind: "after";
                hoisted: boolean;
                data:
                | { inputs: []; event: AST.Statement.EventListener.Fragment.Event; statements: AST.Fragment.Statements }
                | { inputs: [source: AST.Expression.Node]; statements: AST.Fragment.Statements };
            }

            namespace Fragment {
                /** TAB myEvent */
                interface Event {
                    type: "event";
                    data: { channel: AST.Tokens.Channel; event: string };
                }
            }

            type Node = Before | After;

        }

        namespace Comment {
            /** --- NOTE: myComment --- */
            interface Block {
                type: "comment";
                kind: "block";
                data: { inputs: []; comment: string };
            }

            /** - NOTE: myComment */
            interface Inline {
                type: "comment";
                kind: "inline";
                data: { inputs: []; comment: string };
            }

            type Node = AST.Statement.Comment.Block | AST.Statement.Comment.Inline;
        }

        namespace Fragment {
            /**
             * { mySource }
             * IN BROWSER JS { mySource }
             * IN myFrame JS { mySource }
             */
            interface JsBlock {
                type: "source";
                kind: "javascript";
                data: { source: string, frame?: string };
            }

            type Runnable =
                | AST.Expression.Call
                | JsBlock
                | AST.Fragment.Statements;
        }

        /**
         * RUN myFunc(myArg)
         * RUN { myStatements }
         * RUN IN BROWSER JS { mySource }
         */
        interface Run {
            type: "statement";
            kind: "run";
            data: { inputs: []; runnable: AST.Statement.Fragment.Runnable };
        }

        /**
         * LOAD myFunc(myArg)
         * LOAD GLOBALLY myFunc(myArg)
         */
        interface Load {
            type: "statement";
            kind: "load";
            data: { inputs: []; runnable: AST.Statement.Fragment.Runnable; global?: true }
        }

        /**
         * VERIFY myExpression
         * VERIFY "myAlias" BY myExpression
         * CAN VERIFY myExpression
         * CANT VERIFY myExpression
         */
        interface Verify {
            type: "verify";
            kind: "can" | "cant";
            data: { inputs: [condition: AST.Expression.Node]; alias?: string };
        }

        /**
         * MUST VERIFY myExpression
         * MUST CLICK myTarget
         * MUSTNT RUN myFunc(myArg)
         */
        interface Must {
            type: "statement";
            kind: "must" | "mustnt";
            data: { inputs: [statement: AST.Statement.Verify | AST.Statement.Run | AST.Action.Node | AST.StatementExpression.DOMSubject] };
        }

        /** WAIT 2 SECONDS */
        interface Wait {
            type: "statement";
            kind: "wait";
            data: { inputs: [duration: AST.Expression.DurationList] };
        }

        /** WAIT UNTIL myCondition */
        interface WaitUntil {
            type: "statement";
            kind: "wait-until";
            data: { inputs: []; condition: AST.Expression.Node };
        }

        /** LOG myValue */
        interface Log {
            type: "statement";
            kind: "log";
            data: { inputs: [value: AST.Expression.Node] };
        }

        /**
         * DELETE myVariable
         * DELETE myContainer.myKey
         * DELETE $(mySelector)
         */
        interface Delete {
            type: "statement";
            kind: "delete";
            data: { inputs: []; target: AST.Expression.Node };
        }

        /** DEV myFunc(myArg) */
        interface Dev {
            type: "statement";
            kind: "dev";
            data: { inputs: []; call: AST.Expression.Call };
        }

        /**
         * STOP
         * STOP SUITE
         * STOP APP
         * STOP EVENT
         * SKIP
         */
        interface FlowControl {
            type: "statement";
            kind: "stop" | "skip";
            data: { inputs: []; target?: "suite" | "app" | "event" };
        }

        /**
         * myVariable = myValue
         * myContainer.myKey = myValue
         */
        interface Assignment {
            type: "statement";
            kind: "assignment";
            data: { inputs: []; target: AST.Expression.Reference | AST.Expression.Accessor; value: AST.Statement.Assignable };
        }

        type Assignable =
            | AST.Expression.Node
            | AST.StatementExpression.BrowserEventCapture
            | AST.Statement.EventListener.Node
            | AST.Statement.Run
            | AST.Statement.Load
            | AST.Action.Find
            | AST.StatementExpression.DOMSubject;

        type Node =
            | Exclude<AST.Block.Node, AST.Block.Script>
            | AST.Statement.Define.Node
            | AST.Statement.Assignment
            | AST.Action.Node
            | AST.StatementExpression.DOMSubject
            | AST.Statement.FlowControl
            | AST.Statement.EventListener.Node
            | AST.Statement.Comment.Node
            | AST.Statement.Run
            | AST.Statement.Verify
            | AST.Statement.Must
            | AST.Statement.Wait
            | AST.Statement.WaitUntil
            | AST.Statement.Log
            | AST.Statement.Delete
            | AST.Statement.Dev;
    }

    namespace StatementExpression {
        /**
         * CLICK myTarget IN mySubject
         * FIND myTarget IN mySubject IN mySubject
         */
        interface DOMSubject {
            type: "statement-expression";
            kind: "dom-subject";
            data: { inputs: [AST.Expression.Node, ...AST.Expression.Node[]]; statements: AST.Fragment.Statements };
        }

        /**
         * TAB FROM CLICK myTarget
         * POPUP FROM CLICK myTarget
         * DOWNLOAD FROM CLICK myTarget
         */
        interface BrowserEventCapture {
            type: "statement-expression";
            kind: "browser-event-capture";
            data: { inputs: []; type: "tab" | "popup" | "download"; statements: AST.Fragment.Statements };
        }

        type Node = AST.StatementExpression.DOMSubject | AST.StatementExpression.BrowserEventCapture;
    }

}
